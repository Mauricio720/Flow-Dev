import { MapEntityAcceptanceService } from "../application/services/map-links/mapEntityAcceptanceService";
import { MapEntityAcceptanceController } from "../controllers/mapEntityAcceptanceController";
import { requireDatabase } from "./database/client";
import { DrizzleTaskDao } from "./database/dao/tasks/drizzleTaskDao";
import { DrizzleMapEntityAcceptanceDao } from "./database/dao/map-links/drizzleMapEntityAcceptanceDao";
import { createRepositoryAccessService } from "./repositoryAccessFactory";

export function createProductionMapEntityAcceptanceController() {
  const database = requireDatabase();
  return new MapEntityAcceptanceController(new DrizzleTaskDao(database), createRepositoryAccessService(database), new MapEntityAcceptanceService(new DrizzleMapEntityAcceptanceDao(database)));
}
