import { CriteriaService } from "../application/services/terminal/criteriaService";
import type { SessionControlAuthorization } from "../application/services/terminal/sessionControlAuthorization";
import type { SessionLog } from "../application/services/terminal/sessionLog";
import type { SessionMessageDao } from "../application/terminal/sessionInteractionPorts";
import { CriteriaController } from "../controllers/criteriaController";
import type { Database } from "./database/client";
import { DrizzleCriteriaDao } from "./database/dao/terminal/drizzleCriteriaDao";

const CAPTURE_IS_DONE_BY_THE_SESSION_WORKER = async () => undefined;

type CriteriaCompositionInput = { database: Database; control: SessionControlAuthorization; messages: SessionMessageDao; log: SessionLog; now?: () => Date };

export function createCriteriaController({ database, control, messages, log, now }: CriteriaCompositionInput) {
  const criteria = new DrizzleCriteriaDao(database);
  const service = new CriteriaService({ criteria, messages, capture: CAPTURE_IS_DONE_BY_THE_SESSION_WORKER, log, now: now ?? (() => new Date()) });
  return new CriteriaController({ control, criteria, service });
}
