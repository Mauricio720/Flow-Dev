import { and, asc, eq, gt, lte, sql } from "drizzle-orm";
import type { MapChatClaim } from "../../../../application/database/dao/mapChatWorkerDao";
import { MAP_CHAT_MAX_ATTEMPTS, nextMapAttempt, nextMapLease } from "../../../../application/application-map/mapChatWorkerRules";
import { mapChatMessages, mapChatRequests, projectMaps } from "../../schema";
import type { Database } from "../../client";

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

export async function claimMapChat(database: Database, hostId: string, now: Date): Promise<MapChatClaim | null> {
  return database.transaction(async (tx) => {
    await sweepMapChat(tx, now);
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${hostId}), hashtext('system_design'))`);
    const [busy] = await tx.select({ id: mapChatRequests.id }).from(mapChatRequests).where(and(eq(mapChatRequests.hostId, hostId), eq(mapChatRequests.state, "running"), gt(mapChatRequests.leaseUntil, now))).limit(1);
    if (busy) return null;
    const messageId = sql<string>`(${mapChatRequests.context}->>'messageId')::uuid`;
    const [row] = await tx.select({ request: mapChatRequests, projectId: projectMaps.projectId, message: mapChatMessages.content }).from(mapChatRequests).innerJoin(projectMaps, eq(projectMaps.id, mapChatRequests.mapId)).innerJoin(mapChatMessages, and(eq(mapChatMessages.id, messageId), eq(mapChatMessages.role, "user"))).where(and(eq(mapChatRequests.hostId, hostId), eq(mapChatRequests.state, "queued"), lte(mapChatRequests.attempts, MAP_CHAT_MAX_ATTEMPTS - 1))).orderBy(asc(mapChatRequests.createdAt)).limit(1).for("update", { of: [mapChatRequests], skipLocked: true });
    if (!row) return null;
    const attempts = nextMapAttempt(row.request.attempts);
    const fence = row.request.fence + 1;
    await tx.update(mapChatRequests).set({ state: "running", attempts, fence, leaseUntil: nextMapLease(now), startedAt: now }).where(eq(mapChatRequests.id, row.request.id));
    const context = row.request.context as MapChatClaim["context"] & { messageId?: string };
    return { requestId: row.request.id, mapId: row.request.mapId, projectId: row.projectId, userId: row.request.userId, hostId, fence, attempts, message: row.message, context: { levelId: context.levelId, selected: context.selected } };
  });
}

export async function sweepMapChat(database: Database | Tx, now: Date) {
  return database.transaction(async (tx) => {
    const expired = and(eq(mapChatRequests.state, "running"), lte(mapChatRequests.leaseUntil, now));
    const retried = await tx.update(mapChatRequests).set({ state: "queued", leaseUntil: null }).where(and(expired, lte(mapChatRequests.attempts, MAP_CHAT_MAX_ATTEMPTS - 1))).returning({ id: mapChatRequests.id });
    const failed = await tx.update(mapChatRequests).set({ state: "failed", reason: "interrupted", finishedAt: now, leaseUntil: null }).where(and(expired, eq(mapChatRequests.attempts, MAP_CHAT_MAX_ATTEMPTS))).returning({ id: mapChatRequests.id });
    return retried.length + failed.length;
  });
}
