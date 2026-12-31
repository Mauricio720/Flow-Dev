import { and, eq } from "drizzle-orm";
import type { MapPendingRemoval, MapReadDao } from "../../../../application/database/dao/mapReadDao";
import { mapChatRequests, projectMaps } from "../../schema";
import type { Database } from "../../client";
import { readActiveRequest, readChatMessages, readRequestSummaries } from "./mapChatRead";
import { mapItemExists, readMapHistory } from "./mapHistoryRead";

export class DrizzleMapReadDao implements MapReadDao {
  constructor(private readonly database: Database) {}

  async history(projectId: string, itemId: string, cursor?: number) {
    const map = await this.findMap(projectId);
    if (!map || !await mapItemExists(this.database, map.id, itemId)) return { items: [], nextCursor: null, found: false };
    return readMapHistory(this.database, { mapId: map.id, itemId, cursor });
  }

  async chat(input: Parameters<MapReadDao["chat"]>[0]) {
    const map = await this.findMap(input.projectId);
    if (!map) return { messages: [], requests: [], nextCursor: null, active: null, removal: null };
    const { messages, nextCursor } = await readChatMessages(this.database, map.id, input);
    const requests = await readRequestSummaries(this.database, { mapId: map.id, userId: input.userId }, messages);
    const active = await readActiveRequest(this.database, map.id, input);
    const removal = await this.pendingRemoval(map.id, input.userId);
    return { messages, requests, nextCursor, active, removal };
  }

  private findMap(projectId: string) { return this.database.query.projectMaps.findFirst({ where: eq(projectMaps.projectId, projectId) }); }

  private async pendingRemoval(mapId: string, userId: string) {
    const row = await this.database.query.mapChatRequests.findFirst({ where: and(eq(mapChatRequests.mapId, mapId), eq(mapChatRequests.userId, userId), eq(mapChatRequests.removalState, "pending")) });
    return row ? ({ requestId: row.id, removal: row.removal } as MapPendingRemoval) : null;
  }
}
