import type { WorkAuthorization } from "../application/services/assigned-issues/workAuthorization";
import { ExecutionReviewReader } from "../application/services/execution-review/executionReviewReader";
import { ExecutionReviewService } from "../application/services/execution-review/executionReviewService";
import type { RepositoryAccessService } from "../application/services/projects/repositoryAccessService";
import { SessionControlAuthorization } from "../application/services/terminal/sessionControlAuthorization";
import { ConsoleSessionLog, type SessionLog } from "../application/services/terminal/sessionLog";
import { ExecutionReviewController } from "../controllers/executionReviewController";
import { createWorkAuthorization } from "./assignedIssuesComposition";
import { requireDatabase } from "./database/client";
import { DrizzleExecutionReviewDao } from "./database/dao/execution-review/drizzleExecutionReviewDao";
import { DrizzleCriteriaDao } from "./database/dao/terminal/drizzleCriteriaDao";
import { DrizzleTerminalSessionDao } from "./database/dao/terminal/drizzleTerminalSessionDao";
import { createRepositoryAccessService } from "./repositoryAccessFactory";

type Database = ReturnType<typeof requireDatabase>;
export type ExecutionReviewOverrides = { workAuthorization?: Pick<WorkAuthorization, "requireOperate">; repositories?: Pick<RepositoryAccessService, "requireRead">; log?: SessionLog; now?: () => Date };

export function createExecutionReviewController(database: Database, overrides: ExecutionReviewOverrides = {}) {
  const sessions = new DrizzleTerminalSessionDao(database);
  const control = new SessionControlAuthorization({ sessions, authorization: overrides.workAuthorization ?? createWorkAuthorization(database) });
  const reviews = new DrizzleExecutionReviewDao(database);
  const service = new ExecutionReviewService({ reviews, control, criteria: new DrizzleCriteriaDao(database), log: overrides.log ?? new ConsoleSessionLog(), now: overrides.now ?? (() => new Date()) });
  const reader = new ExecutionReviewReader({ reviews, sessions, control });
  return new ExecutionReviewController({ repositories: overrides.repositories ?? createRepositoryAccessService(database), reader, service });
}

export function createProductionExecutionReviewController() {
  return createExecutionReviewController(requireDatabase());
}
