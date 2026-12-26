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
import { DrizzleAutomationDao } from "./database/dao/automation/drizzleAutomationDao";
import { DrizzleTerminalSessionDao } from "./database/dao/terminal/drizzleTerminalSessionDao";
import { createRepositoryAccessService } from "./repositoryAccessFactory";
import { createMachineBoundAuthorization } from "./machineComposition";
import type { WorkReadInput } from "../application/services/assigned-issues/workAuthorization";

type Database = ReturnType<typeof requireDatabase>;
export type ExecutionReviewOverrides = { workAuthorization?: Pick<WorkAuthorization, "requireOperate">; repositories?: Pick<RepositoryAccessService, "requireRead">; log?: SessionLog; now?: () => Date; hostId?: string };

export function createExecutionReviewController(database: Database, overrides: ExecutionReviewOverrides = {}) {
  const sessions = new DrizzleTerminalSessionDao(database);
  const authorization = createMachineBoundAuthorization(database, { authorization: overrides.workAuthorization ?? createWorkAuthorization(database), hostId: overrides.hostId });
  const control = new SessionControlAuthorization({ sessions, authorization });
  const reviews = new DrizzleExecutionReviewDao(database);
  const service = new ExecutionReviewService({ reviews, control, criteria: new DrizzleCriteriaDao(database), log: overrides.log ?? new ConsoleSessionLog(), now: overrides.now ?? (() => new Date()) });
  const readerControl = new SessionControlAuthorization({ sessions, authorization: createExecutionReviewReadAuthorization(database, overrides.workAuthorization ?? createWorkAuthorization(database), overrides.hostId) });
  const reader = new ExecutionReviewReader({ reviews, sessions, control: readerControl, roundLimit: new DrizzleAutomationDao(database) });
  return new ExecutionReviewController({ repositories: overrides.repositories ?? createRepositoryAccessService(database), reader, service });
}

function createExecutionReviewReadAuthorization(database: Database, authorization: Pick<WorkAuthorization, "requireOperate">, hostId?: string) {
  const machineAuthorization = createMachineBoundAuthorization(database, { authorization, hostId });
  return {
    requireOperate(input: WorkReadInput, options: import("../application/services/assigned-issues/workAuthorization").OperateOptions = {}) {
      return machineAuthorization.requireOperateWithoutLog(input, options);
    },
  };
}

export function createProductionExecutionReviewController() {
  return createExecutionReviewController(requireDatabase());
}
