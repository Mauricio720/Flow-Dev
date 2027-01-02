import type { AttachmentFileStore } from "../application/terminal/attachmentFileStore";
import { createMapContextService } from "../application/services/map-context/mapContextService";
import { SessionMapContext } from "../application/services/map-context/sessionMapContext";
import type { MapContextLog } from "../application/services/map-context/mapContextLog";
import { DrizzleMapContextDao } from "./database/dao/map-context/drizzleMapContextDao";
import type { Database } from "./database/client";
import { FsCheckoutFileReader } from "./terminal/fsCheckoutFileReader";
import { missingMapGuides } from "../application/services/map-context/missingGuides";
import { MapContextController } from "../controllers/mapContextController";
import { DrizzleMapContextHistoryDao } from "./database/dao/map-context/mapContextHistory";
import { createRepositoryAccessService } from "./repositoryAccessFactory";
import { requireDatabase } from "./database/client";

export function createSessionMapContext(database: Database, files: Pick<AttachmentFileStore, "writeSessionFile">, log: MapContextLog) {
  const service = createMapContextService(new DrizzleMapContextDao(database));
  const checkoutFiles = new FsCheckoutFileReader();
  return new SessionMapContext(service, files, log, (checkoutPath, input) => missingMapGuides({ checkoutPath, context: input, files: checkoutFiles }));
}

export function createProductionMapContextController() {
  const database = requireDatabase();
  return new MapContextController(new DrizzleMapContextHistoryDao(database), createRepositoryAccessService(database));
}
