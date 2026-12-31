import { MapChangeService } from "../application/services/application-map/mapChangeService";
import { MapChatService } from "../application/services/application-map/mapChatService";
import { MapQueryService } from "../application/services/application-map/mapQueryService";
import { ReadAccessGate } from "../application/services/projects/readAccessGate";
import { DrizzleMapDao } from "./database/dao/application-map/drizzleMapDao";
import { DrizzleMapChatDao } from "./database/dao/application-map/drizzleMapChatDao";
import { DrizzleMapReadDao } from "./database/dao/application-map/drizzleMapReadDao";
import { machineIdentity } from "./terminal/machineIdentity";
import { ApplicationMapController } from "../controllers/applicationMapController";
import { createRepositoryAccessService } from "./repositoryAccessFactory";
import { requireDatabase, type Database } from "./database/client";

export function createMapChangeService(database: Database, options?: { now?: () => Date; repositories?: ConstructorParameters<typeof MapChangeService>[1] }) {
  return new MapChangeService(new DrizzleMapDao(database), options?.repositories ?? createRepositoryAccessService(database), options?.now);
}

export function createMapChatService(database: Database, options?: { now?: () => Date; hostId?: () => string }) {
  return new MapChatService(new DrizzleMapChatDao(database, options?.now), createRepositoryAccessService(database), options?.hostId ?? machineIdentity);
}

export function createMapQueryService(database: Database, options?: { now?: () => number }) {
  const repositories = createRepositoryAccessService(database);
  const now = options?.now ? () => new Date(options.now!()) : undefined;
  return new MapQueryService({ dao: new DrizzleMapDao(database), access: new ReadAccessGate(repositories, options?.now), reads: new DrizzleMapReadDao(database), currentHostId: machineIdentity(), now });
}

export function createProductionApplicationMapController() {
  const database = requireDatabase();
  return new ApplicationMapController(createMapQueryService(database), createMapChatService(database), createMapChangeService(database));
}
