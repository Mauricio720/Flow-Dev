import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { MapError } from "../../../../application/application-map/mapErrors";
import type { MapChatRequest, MapChatSubmission } from "../../../../application/database/dao/mapChatDao";
import { PROJECT_READING_KIND } from "../../../../application/application-map/projectReadingRules";
import { requireEmptyMap, storedMapContext } from "./mapReadingGuard";
import { mapChatMessages, mapChatRequests, projectMaps } from "../../schema";
import type { Database } from "../../client";

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

export async function submitMapChat(database: Database, input: MapChatSubmission, now: Date): Promise<MapChatRequest> {
  return database.transaction(async (tx) => {
    await tx.insert(projectMaps).values({ projectId: input.projectId, createdAt: now }).onConflictDoNothing();
    const [map] = await tx.select().from(projectMaps).where(eq(projectMaps.projectId, input.projectId)).for("update");
    if (!map) throw new Error("Application map disappeared during submission.");
    const [existing] = await tx.select().from(mapChatRequests).where(and(eq(mapChatRequests.userId, input.userId), eq(mapChatRequests.requestKey, input.requestKey))).limit(1);
    if (existing) return { ...(await toRequest(tx, existing)), projectId: input.projectId };
    const [active] = await tx.select({ id: mapChatRequests.id }).from(mapChatRequests).where(and(eq(mapChatRequests.mapId, map.id), eq(mapChatRequests.userId, input.userId), inArray(mapChatRequests.state, ["queued", "running"]))).limit(1);
    if (active) throw new MapError("request_active", "Você já tem um pedido do mapa em andamento neste projeto.");
    if (input.context.kind === PROJECT_READING_KIND) await requireEmptyMap(tx, map.id);
    await discardPendingRemovals(tx, { mapId: map.id, userId: input.userId, now });
    const [request] = await tx.insert(mapChatRequests).values({ mapId: map.id, userId: input.userId, requestKey: input.requestKey, hostId: input.hostId, context: input.context, state: "queued", createdAt: now }).returning();
    if (!request) throw new Error("Map chat request insert did not return a row.");
    const [message] = await tx.insert(mapChatMessages).values({ mapId: map.id, userId: input.userId, role: "user", content: input.message, requestId: request.id, sequence: await nextSequence(tx, map.id, input.userId), createdAt: now }).returning({ id: mapChatMessages.id });
    await tx.update(mapChatRequests).set({ context: { ...input.context, messageId: message?.id } }).where(eq(mapChatRequests.id, request.id));
    return { ...(await toRequest(tx, request, input.message)), projectId: input.projectId };
  });
}

async function discardPendingRemovals(tx: Tx, { mapId, userId, now }: { mapId: string; userId: string; now: Date }) {
  const rows = await tx.update(mapChatRequests).set({ removalState: "discarded" }).where(and(eq(mapChatRequests.mapId, mapId), eq(mapChatRequests.userId, userId), eq(mapChatRequests.removalState, "pending"))).returning({ id: mapChatRequests.id });
  for (const row of rows) await insertMapChatMessage(tx, { mapId, userId, role: "system", content: "Remoção descartada", requestId: row.id, now });
}

export async function insertMapChatMessage(tx: Tx, input: { mapId: string; userId: string; role: "user" | "system"; content: string; requestId: string; now: Date }) {
  await tx.insert(mapChatMessages).values({ mapId: input.mapId, userId: input.userId, role: input.role, content: input.content, requestId: input.requestId, sequence: await nextSequence(tx, input.mapId, input.userId), createdAt: input.now });
}

async function nextSequence(tx: Tx, mapId: string, userId: string) {
  const [sequenceRow] = await tx.select({ next: sql<number>`coalesce(max(${mapChatMessages.sequence}), 0) + 1` }).from(mapChatMessages).where(and(eq(mapChatMessages.mapId, mapId), eq(mapChatMessages.userId, userId)));
  return Number(sequenceRow?.next ?? 1);
}

export async function requestForUser(tx: Tx, requestId: string, userId: string) {
  const [row] = await tx.select().from(mapChatRequests).where(and(eq(mapChatRequests.id, requestId), eq(mapChatRequests.userId, userId))).limit(1);
  if (!row) return null;
  const request = await toRequest(tx, row);
  const [map] = await tx.select({ projectId: projectMaps.projectId }).from(projectMaps).where(eq(projectMaps.id, row.mapId)).limit(1);
  return map ? { ...request, projectId: map.projectId } : null;
}

export async function toRequest(tx: Tx, row: typeof mapChatRequests.$inferSelect, content?: string): Promise<MapChatRequest> {
  const [message] = await tx.select({ content: mapChatMessages.content }).from(mapChatMessages).where(and(eq(mapChatMessages.requestId, row.id), eq(mapChatMessages.role, "user"))).orderBy(desc(mapChatMessages.sequence)).limit(1);
  return { requestId: row.id, mapId: row.mapId, projectId: "", userId: row.userId, hostId: row.hostId, state: row.state as MapChatRequest["state"], message: content ?? message?.content ?? "", context: storedMapContext(row.context), attempts: row.attempts, fence: row.fence };
}
