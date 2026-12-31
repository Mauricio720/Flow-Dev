import { and, eq, inArray } from "drizzle-orm";
import { MapError } from "../../../../application/application-map/mapErrors";
import type { MapChatRequest } from "../../../../application/database/dao/mapChatDao";
import { mapChatRequests, projectMaps } from "../../schema";
import { PROJECT_READING_KIND } from "../../../../application/application-map/projectReadingRules";
import { requireEmptyMap } from "./mapReadingGuard";
import type { Database } from "../../client";
import { insertMapChatMessage, requestForUser, toRequest } from "./mapChatSubmission";

export async function retryMapChat(database: Database, input: { projectId: string; requestId: string; userId: string; requestKey: string; hostId: string; now: Date }): Promise<MapChatRequest> {
  return database.transaction(async (tx) => {
    const previous = await requestForUser(tx, input.requestId, input.userId);
    if (!previous || previous.projectId !== input.projectId) throw new MapError("request_not_found", "O pedido não foi encontrado.");
    if (previous.state !== "failed") throw new MapError("request_not_retryable", "Só é possível tentar de novo um pedido que falhou.");
    const [previousRow] = await tx.select({ context: mapChatRequests.context }).from(mapChatRequests).where(eq(mapChatRequests.id, previous.requestId)).limit(1);
    const [active] = await tx.select({ id: mapChatRequests.id }).from(mapChatRequests).where(and(eq(mapChatRequests.mapId, previous.mapId), eq(mapChatRequests.userId, input.userId), inArray(mapChatRequests.state, ["queued", "running"]))).limit(1);
    if (active) throw new MapError("request_active", "Você já tem um pedido do mapa em andamento neste projeto.");
    if (previous.context.kind === PROJECT_READING_KIND) await requireEmptyMap(tx, previous.mapId);
    const [row] = await tx.insert(mapChatRequests).values({ mapId: previous.mapId, userId: input.userId, requestKey: input.requestKey, hostId: input.hostId, context: previousRow!.context, state: "queued", createdAt: input.now }).returning();
    if (!row) throw new Error("Map chat retry insert did not return a row.");
    return { ...(await toRequest(tx, row, previous.message)), projectId: input.projectId };
  });
}

export async function cancelMapChat(database: Database, input: { projectId: string; requestId: string; userId: string; now: Date }) {
  return database.transaction(async (tx) => {
    const request = await requestForUser(tx, input.requestId, input.userId);
    if (!request || request.projectId !== input.projectId) throw new MapError("request_not_found", "O pedido não foi encontrado.");
    if (request.state !== "queued" && request.state !== "running") throw new MapError("request_cancelled", "O pedido já foi encerrado.");
    const [row] = await tx.update(mapChatRequests).set({ state: "cancelled", finishedAt: input.now, leaseUntil: null }).where(and(eq(mapChatRequests.id, input.requestId), inArray(mapChatRequests.state, ["queued", "running"]))).returning();
    if (!row) throw new MapError("request_cancelled", "O pedido já foi encerrado.");
    return { ...request, state: "cancelled" as const };
  });
}

export async function discardMapRemoval(database: Database, input: { projectId: string; requestId: string; userId: string; now: Date }) {
  return database.transaction(async (tx) => {
    const [map] = await tx.select({ id: projectMaps.id }).from(projectMaps).where(eq(projectMaps.projectId, input.projectId)).for("update");
    const request = await requestForUser(tx, input.requestId, input.userId);
    if (!map || !request || request.projectId !== input.projectId) throw new MapError("request_not_found", "O pedido não foi encontrado.");
    const [row] = await tx.update(mapChatRequests).set({ removalState: "discarded" }).where(and(eq(mapChatRequests.id, input.requestId), eq(mapChatRequests.userId, input.userId), eq(mapChatRequests.removalState, "pending"))).returning({ id: mapChatRequests.id, mapId: mapChatRequests.mapId });
    if (!row) throw new MapError("removal_not_pending", "A remoção não está mais pendente.");
    await insertMapChatMessage(tx, { mapId: row.mapId, userId: input.userId, role: "system", content: "Remoção descartada", requestId: row.id, now: input.now });
  });
}
