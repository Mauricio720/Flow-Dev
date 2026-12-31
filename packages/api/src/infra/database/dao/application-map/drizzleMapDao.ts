import { and, desc, eq } from "drizzle-orm";
import type { MapDao } from "../../../../application/database/dao/mapDao";
import { mapChatMessages, mapChatRequests, projectMaps } from "../../schema";
import type { Database } from "../../client";
import { writeChanges } from "./mapChangeWriter";
import { insertRevisions } from "./mapRevisionWriter";
import { placeEntities } from "./mapPlacement";
import { readMapSnapshot, readMapVersion } from "./mapSnapshot";
import { insertRemovalRevision, makeRemovalList, removeListedItems } from "./mapRemovalWriter";
import { saveMapPositions } from "./mapPositionWriter";
import { MapError } from "../../../../application/application-map/mapErrors";
import { hasActiveMapClaim } from "./mapChatClaimGuard";
import { summarizeMapWrite } from "../../../../application/application-map/mapRefusalCounts";
import { hasActiveEntities, PROJECT_READING_KIND, PROJECT_READING_NESTED_LEVELS } from "../../../../application/application-map/projectReadingRules";
import { planMapChanges } from "../../../../application/application-map/planMapChanges";

export class DrizzleMapDao implements MapDao {
  constructor(private readonly database: Database) {}

  snapshot(projectId: string) { return readMapSnapshot(this.database, projectId); }
  version(projectId: string) { return readMapVersion(this.database, projectId); }

  async confirmRemoval(input: Parameters<MapDao["confirmRemoval"]>[0]) {
    return this.database.transaction(async (tx) => {
      const [map] = await tx.select().from(projectMaps).where(eq(projectMaps.projectId, input.projectId)).for("update");
      if (!map) throw new MapError("request_not_found", "O pedido não foi encontrado.");
      const [request] = await tx.select().from(mapChatRequests).where(and(eq(mapChatRequests.id, input.requestId), eq(mapChatRequests.userId, input.actorId), eq(mapChatRequests.mapId, map.id))).limit(1);
      if (!request) throw new MapError("request_not_found", "O pedido não foi encontrado.");
      if (request.removalState !== "pending") throw new MapError("removal_resolved", "Esta remoção já foi resolvida.");
      const snapshot = await readMapSnapshot(tx, input.projectId);
      if (!snapshot) throw new MapError("request_not_found", "O pedido não foi encontrado.");
      const storedRemoval = request.removal as { entityId?: string; entityIds?: string[] } | null;
      const removal = storedRemoval ? makeRemovalList(snapshot, storedRemoval.entityIds ?? [storedRemoval.entityId ?? ""]) : { items: [], listHash: "" };
      if (removal.listHash !== input.listHash) {
        await tx.update(mapChatRequests).set({ removal: { ...storedRemoval, ...removal } }).where(eq(mapChatRequests.id, request.id));
        return { changed: true as const, removal };
      }
      const start = map.revisionNumber;
      await removeListedItems(tx, removal.items, { mapId: map.id, now: input.now });
      for (const [index, item] of removal.items.entries()) await insertRemovalRevision(tx, { mapId: map.id, number: start + index + 1, item, snapshot, actorId: input.actorId, requestId: input.requestId, now: input.now });
      await tx.update(projectMaps).set({ revisionNumber: start + removal.items.length }).where(eq(projectMaps.id, map.id));
      await tx.update(mapChatRequests).set({ removalState: "confirmed" }).where(eq(mapChatRequests.id, request.id));
      return { changed: false as const, revisions: removal.items.map((_, index) => start + index + 1) };
    });
  }

  movePositions(input: Parameters<MapDao["movePositions"]>[0]) { return saveMapPositions(this.database, input.projectId, input.positions); }

  respond(input: Parameters<MapDao["respond"]>[0]) {
    return this.database.transaction(async (tx) => {
      if (!await hasActiveMapClaim(tx, input.claim, input.now)) return false;
      const { requestId, mapId, userId } = input.claim;
      await tx.update(mapChatRequests).set({ state: "done", provider: input.choice.provider, model: input.choice.model, effort: input.choice.effort, result: { applied: [], refused: [] }, finishedAt: input.now, leaseUntil: null }).where(eq(mapChatRequests.id, requestId));
      await tx.insert(mapChatMessages).values({ mapId, userId, role: "assistant", content: input.message, requestId, sequence: await nextMessageSequence(tx, mapId, userId), createdAt: input.now });
      return true;
    });
  }

  async apply(input: Parameters<MapDao["apply"]>[0]) {
    return this.database.transaction(async (tx) => {
      const [map] = await tx.select().from(projectMaps).where(eq(projectMaps.id, input.claim.mapId)).for("update");
      if (!map) return false;
      if (!await hasActiveMapClaim(tx, input.claim, input.now)) return false;
      const { requestId, userId } = input.claim;
      const snapshot = await readMapSnapshot(tx, input.claim.projectId);
      if (!snapshot) return false;
      const reading = input.claim.context.kind === PROJECT_READING_KIND;
      if (reading && hasActiveEntities(snapshot.entities)) throw new Error("map_not_empty");
      const plan = planMapChanges({ snapshot, references: input.references, operations: input.operations, nestedLevels: reading ? PROJECT_READING_NESTED_LEVELS : undefined, now: input.now });
      const { changes, refused } = plan;
      await writeChanges(tx, changes, { mapId: map.id, now: input.now });
      const savedSnapshot = await readMapSnapshot(tx, input.claim.projectId);
      if (!savedSnapshot) throw new MapError("request_not_found", "O pedido não foi encontrado.");
      await placeEntities(tx, savedSnapshot, changes);
      const entityIds = plan.removalTargets.filter((id) => savedSnapshot.entities.some((entity) => entity.id === id && entity.removedAt === null));
      const removal = entityIds.length ? { entityId: entityIds[0]!, entityIds, ...makeRemovalList(savedSnapshot, entityIds) } : null;
      const applied = await insertRevisions(tx, { mapId: map.id, userId, requestId, changes, snapshot: savedSnapshot, start: map.revisionNumber, now: input.now });
      await tx.update(mapChatRequests).set({ state: "done", provider: input.choice.provider, model: input.choice.model, effort: input.choice.effort, result: { applied, refused }, removal, removalState: removal ? "pending" : null, finishedAt: input.now, leaseUntil: null }).where(eq(mapChatRequests.id, requestId));
      if (input.message) await tx.insert(mapChatMessages).values({ mapId: map.id, userId, role: "assistant", content: input.message, requestId, sequence: await nextMessageSequence(tx, map.id, userId), createdAt: input.now });
      return summarizeMapWrite(applied.length, refused);
    });
  }
}

async function nextMessageSequence(tx: Parameters<Parameters<Database["transaction"]>[0]>[0], mapId: string, userId: string) {
  const [row] = await tx.select({ next: mapChatMessages.sequence }).from(mapChatMessages).where(and(eq(mapChatMessages.mapId, mapId), eq(mapChatMessages.userId, userId))).orderBy(desc(mapChatMessages.sequence)).limit(1);
  return (row?.next ?? 0) + 1;
}
