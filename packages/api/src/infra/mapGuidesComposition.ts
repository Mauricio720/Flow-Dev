import { MapGuideService } from "../application/services/map-guides/mapGuideService";
import { MapGuidesController } from "../controllers/mapGuidesController";
import { createProjectGuideSource } from "./comprehensionComposition";
import { requireDatabase } from "./database/client";
import { DrizzleMapGuideDao } from "./database/dao/map-guides/drizzleMapGuideDao";
import { createRepositoryAccessService } from "./repositoryAccessFactory";

export function createProductionMapGuidesController() {
  const database = requireDatabase();
  const source = createProjectGuideSource(database);
  const guides = new MapGuideService(new DrizzleMapGuideDao(database), source);
  return new MapGuidesController(guides, createRepositoryAccessService(database));
}
