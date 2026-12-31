import { and, asc, desc, eq, isNotNull, sql } from "drizzle-orm";
import type { MapPromptDao, MapPromptData } from "../../../../application/database/dao/mapPromptDao";
import { mapChatMessages, mapChatRequests, mapConnections, mapEntities, mapRevisions, projectMaps } from "../../schema";
import type { Database } from "../../client";
import { readMapSnapshot } from "./mapSnapshot";

const MESSAGE_LIMIT = 20;
const REVISION_LIMIT = 30;
const REMOVED_LIMIT = 50;

export class DrizzleMapPromptDao implements MapPromptDao {
  constructor(private readonly database: Database) {}

  async read(projectId: string, userId: string, requestId: string): Promise<MapPromptData | null> {
    const messageId = sql<string>`(${mapChatRequests.context}->>'messageId')::uuid`;
    const [row] = await this.database.select({ request: mapChatRequests, message: mapChatMessages.content, mapProjectId: projectMaps.projectId }).from(mapChatRequests).innerJoin(projectMaps, eq(projectMaps.id, mapChatRequests.mapId)).innerJoin(mapChatMessages, and(eq(mapChatMessages.id, messageId), eq(mapChatMessages.role, "user"))).where(and(eq(projectMaps.projectId, projectId), eq(mapChatRequests.userId, userId), eq(mapChatRequests.id, requestId))).limit(1);
    if (!row) return null;
    const [snapshot, messages, revisions, removed] = await Promise.all([readMapSnapshot(this.database, projectId), this.readMessages(row.request.mapId, userId), this.readRevisions(row.request.mapId), this.readRemoved(row.request.mapId)]);
    if (!snapshot) return null;
    const context = row.request.context as MapPromptData["context"] & { messageId?: string };
    return { message: row.message, context: { levelId: context.levelId, selected: context.selected }, snapshot, messages, revisions, removed };
  }

  private readMessages(mapId: string, userId: string) { return this.database.select({ role: mapChatMessages.role, content: mapChatMessages.content }).from(mapChatMessages).where(and(eq(mapChatMessages.mapId, mapId), eq(mapChatMessages.userId, userId))).orderBy(desc(mapChatMessages.sequence)).limit(MESSAGE_LIMIT).then((rows) => rows.reverse()); }
  private readRevisions(mapId: string) { return this.database.select().from(mapRevisions).where(eq(mapRevisions.mapId, mapId)).orderBy(desc(mapRevisions.number)).limit(REVISION_LIMIT); }
  private async readRemoved(mapId: string) {
    const entities = await this.database.select().from(mapEntities).where(and(eq(mapEntities.mapId, mapId), isNotNull(mapEntities.removedAt))).orderBy(desc(mapEntities.removedAt), sql`${mapEntities.name} asc`).limit(REMOVED_LIMIT);
    const connections = await this.database.select().from(mapConnections).where(and(eq(mapConnections.mapId, mapId), isNotNull(mapConnections.removedAt))).orderBy(desc(mapConnections.removedAt), asc(mapConnections.id)).limit(REMOVED_LIMIT);
    return [...entities.map((item) => ({ kind: "entity", ...item })), ...connections.map((item) => ({ kind: "connection", ...item }))].sort((left, right) => new Date(right.removedAt!).getTime() - new Date(left.removedAt!).getTime() || left.id.localeCompare(right.id)).slice(0, REMOVED_LIMIT);
  }
}
