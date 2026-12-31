import { and, desc, eq, gt, inArray, lt, or } from "drizzle-orm";
import type { MapChatMessage, MapReadDao, MapRequestSummary } from "../../../../application/database/dao/mapReadDao";
import { machineName } from "../../../../application/services/machines/machineName";
import { mapChatMessages, mapChatRequests } from "../../schema";
import type { Database } from "../../client";

const CHAT_PAGE_SIZE = 50;
const STALLED_MS = 2 * 60 * 1000;
type ChatInput = Parameters<MapReadDao["chat"]>[0];

export async function readChatMessages(database: Database, mapId: string, input: ChatInput) {
  const filter = and(eq(mapChatMessages.mapId, mapId), eq(mapChatMessages.userId, input.userId), input.cursor ? lt(mapChatMessages.sequence, input.cursor) : undefined);
  const rows = await database.select({ id: mapChatMessages.id, sequence: mapChatMessages.sequence, role: mapChatMessages.role, content: mapChatMessages.content, requestId: mapChatMessages.requestId, createdAt: mapChatMessages.createdAt }).from(mapChatMessages).where(filter).orderBy(desc(mapChatMessages.sequence)).limit(CHAT_PAGE_SIZE + 1);
  const messages = rows.slice(0, CHAT_PAGE_SIZE).reverse() as MapChatMessage[];
  return { messages, nextCursor: rows.length > CHAT_PAGE_SIZE ? rows[CHAT_PAGE_SIZE - 1]!.sequence : null };
}

export async function readRequestSummaries(database: Database, { mapId, userId }: { mapId: string; userId: string }, messages: MapChatMessage[]) {
  const own = and(eq(mapChatRequests.mapId, mapId), eq(mapChatRequests.userId, userId));
  const [latest] = await database.select({ id: mapChatRequests.id }).from(mapChatRequests).where(own).orderBy(desc(mapChatRequests.createdAt)).limit(1);
  if (!latest) return [];
  const referenced = messages.flatMap((message) => (message.requestId ? [message.requestId] : []));
  const rows = await database.select().from(mapChatRequests).where(and(own, or(eq(mapChatRequests.id, latest.id), inArray(mapChatRequests.id, referenced)))).orderBy(mapChatRequests.createdAt);
  return rows.map(({ id, state, reason, provider, result }) => ({ id, state, reason, provider, result }) as MapRequestSummary);
}

export async function readActiveRequest(database: Database, mapId: string, input: ChatInput) {
  const [row] = await database.select().from(mapChatRequests).where(and(eq(mapChatRequests.mapId, mapId), eq(mapChatRequests.userId, input.userId), inArray(mapChatRequests.state, ["queued", "running"]))).limit(1);
  if (!row) return null;
  const machine = row.state === "running" && row.hostId !== input.currentHostId ? machineName(row.hostId, input.currentHostId) : null;
  const [busy] = await database.select({ id: mapChatRequests.id }).from(mapChatRequests).where(and(eq(mapChatRequests.hostId, row.hostId), eq(mapChatRequests.state, "running"), gt(mapChatRequests.leaseUntil, input.now))).limit(1);
  const stalled = row.state === "queued" && row.createdAt.getTime() < input.now.getTime() - STALLED_MS && !busy;
  return { id: row.id, state: row.state as "queued" | "running", createdAt: row.createdAt, machine, stalledMachine: stalled ? machineName(row.hostId) : null };
}
