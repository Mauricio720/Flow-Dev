import { LocalCheckoutController } from "../controllers/localCheckoutController";
import { LocalCheckoutService } from "../application/services/projects/localCheckoutService";
import { requireDatabase } from "./database/client";
import { DrizzleAccessDao } from "./database/dao/drizzleAccessDao";
import { DrizzleLocalCheckoutDao } from "./database/dao/projects/drizzleLocalCheckoutDao";
import { DrizzleProjectDao } from "./database/dao/projects/drizzleProjectDao";
import { ExecGitCheckoutInspector } from "./terminal/execGitCheckoutInspector";
import { ZenityFolderPicker } from "./terminal/zenityFolderPicker";
import { machineIdentity } from "./terminal/machineIdentity";

type Database = ReturnType<typeof requireDatabase>;

export function createLocalCheckoutService(database: Database, hostId = machineIdentity()) {
  return new LocalCheckoutService({ checkouts: new DrizzleLocalCheckoutDao(database, hostId), inspector: new ExecGitCheckoutInspector(), projects: new DrizzleProjectDao(database), permissions: new DrizzleAccessDao(database), picker: new ZenityFolderPicker() });
}

export function createProductionLocalCheckoutController() {
  return new LocalCheckoutController(createLocalCheckoutService(requireDatabase()));
}
