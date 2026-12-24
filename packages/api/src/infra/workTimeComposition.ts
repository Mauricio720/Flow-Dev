import { WorkTimeService } from "../application/services/work-time/workTimeService";
import { WorkTimeController } from "../controllers/workTimeController";
import { createWorkAuthorization } from "./assignedIssuesComposition";
import { requireDatabase, type Database } from "./database/client";
import { DrizzlePublicationDao } from "./database/dao/publication/drizzlePublicationDao";
import { DrizzleTerminalExecutionDao } from "./database/dao/terminal/drizzleTerminalExecutionDao";
import { DrizzleWorkTimeDao } from "./database/dao/work-time/drizzleWorkTimeDao";

export function createWorkTimeService(database: Database, now: () => Date = () => new Date()) {
  return new WorkTimeService({ times: new DrizzleWorkTimeDao(database), sessions: new DrizzleTerminalExecutionDao(database), publications: new DrizzlePublicationDao(database), now });
}

export function createProductionWorkTimeController() {
  const database = requireDatabase();
  return new WorkTimeController({ service: createWorkTimeService(database), authorization: createWorkAuthorization(database) });
}
