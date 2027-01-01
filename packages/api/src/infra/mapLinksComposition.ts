import { MapLinkService } from "../application/services/map-links/mapLinkService";
import { MapLinksController } from "../controllers/mapLinksController";
import { requireDatabase } from "./database/client";
import { DrizzleMapLinkDao } from "./database/dao/map-links/mapLinkWriter";
import { DrizzleTaskDao } from "./database/dao/tasks/drizzleTaskDao";
import { createRepositoryAccessService } from "./repositoryAccessFactory";

export function createProductionMapLinksController() {
  const database = requireDatabase();
  const tasks = new DrizzleTaskDao(database);
  const links = new DrizzleMapLinkDao(database);
  const service = new MapLinkService(links, tasks);
  return new MapLinksController(service, createRepositoryAccessService(database));
}
