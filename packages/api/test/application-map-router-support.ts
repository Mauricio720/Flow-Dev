import { asc } from "drizzle-orm";
import { removalSet } from "../src/application/application-map/removalSet";
import { MapChangeService } from "../src/application/services/application-map/mapChangeService";
import { MapChatService } from "../src/application/services/application-map/mapChatService";
import { MapQueryService } from "../src/application/services/application-map/mapQueryService";
import { ReadAccessGate } from "../src/application/services/projects/readAccessGate";
import { ApplicationMapController } from "../src/controllers/applicationMapController";
import { DrizzleMapChatDao } from "../src/infra/database/dao/application-map/drizzleMapChatDao";
import { DrizzleMapDao } from "../src/infra/database/dao/application-map/drizzleMapDao";
import { DrizzleMapReadDao } from "../src/infra/database/dao/application-map/drizzleMapReadDao";
import { mapChatMessages, mapChatRequests, mapEntities, mapPositions, mapRevisions, projectMaps } from "../src/infra/database/schema";
import { createApplicationMapRouter } from "../src/routers/applicationMap";
import { repositoryAccess, NOW, type CaseWorld } from "./application-map-case-support";

export const ENTITY_NAME = "Pedidos reservados";
export const CHAT_TEXT = "Conversa reservada";

export function realCaller(world: CaseWorld, userId: string) {
  const { database } = world.state;
  const repositories = repositoryAccess(world.state);
  const now = () => NOW;
  const queries = new MapQueryService({ dao: new DrizzleMapDao(database), access: new ReadAccessGate(repositories), reads: new DrizzleMapReadDao(database), currentHostId: "host-ana", now });
  const chat = new MapChatService(new DrizzleMapChatDao(database, now), repositories, () => "host-ana");
  const changes = new MapChangeService(new DrizzleMapDao(database), repositories, now);
  return createApplicationMapRouter(new ApplicationMapController(queries, chat, changes)).createCaller({ principal: { userId }, requestId: "application-map" });
}

export async function seedPersonMap(world: CaseWorld, userId: string, options: { queued?: boolean } = {}) {
  const { database } = world.state;
  const [map] = await database.insert(projectMaps).values({ projectId: world.project.id, revisionNumber: 1 }).returning();
  const [entity] = await database.insert(mapEntities).values({ mapId: map!.id, type: "backend", name: ENTITY_NAME }).returning();
  await database.insert(mapRevisions).values({ mapId: map!.id, number: 1, itemKind: "entity", itemId: entity!.id, action: "created", after: { name: ENTITY_NAME }, authorUserId: userId });
  const request = { mapId: map!.id, userId, hostId: "host-ana", context: { levelId: null, selected: null } };
  const [failed, removal] = await database.insert(mapChatRequests).values([
    { ...request, requestKey: "falhou", state: "failed", reason: "provider_failed" },
    { ...request, requestKey: "remocao", state: "done", removalState: "pending", removal: { entityId: entity!.id } },
  ]).returning();
  const [active] = options.queued ? await database.insert(mapChatRequests).values({ ...request, requestKey: "ativo" }).returning() : [];
  await database.insert(mapChatMessages).values({ mapId: map!.id, userId, sequence: 1, role: "user", content: CHAT_TEXT, requestId: failed!.id });
  const { listHash } = removalSet((await new DrizzleMapDao(database).snapshot(world.project.id))!, [entity!.id]);
  return { entityId: entity!.id, failedId: failed!.id, removalId: removal!.id, activeId: active?.id ?? "", listHash };
}

export async function mapState(world: CaseWorld) {
  const { database } = world.state;
  const requests = await database.select({ key: mapChatRequests.requestKey, state: mapChatRequests.state, removalState: mapChatRequests.removalState }).from(mapChatRequests).orderBy(asc(mapChatRequests.requestKey));
  const removed = (await database.select().from(mapEntities)).filter((item) => item.removedAt !== null).length;
  const positions = (await database.select().from(mapPositions)).length;
  const revisions = (await database.select().from(mapRevisions)).length;
  const messages = (await database.select().from(mapChatMessages)).length;
  return { requests, removed, positions, revisions, messages };
}
