import { QaImageController } from "../controllers/qaImageController";
import { requireDatabase } from "./database/client";
import { DrizzleQaImageDao } from "./database/dao/review/drizzleQaImageDao";
import { createRepositoryAccessService } from "./repositoryAccessFactory";

export function createProductionQaImageController() {
  const database = requireDatabase();
  return new QaImageController(new DrizzleQaImageDao(database), createRepositoryAccessService(database));
}
