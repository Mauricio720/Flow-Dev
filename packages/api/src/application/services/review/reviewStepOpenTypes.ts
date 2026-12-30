import type { ReviewCycleWorkerDao } from "../../database/dao/reviewCycleWorkerDao";
import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ReviewFixBatchDao } from "../../database/dao/reviewFixBatchDao";
import type { AgentChoice } from "../../terminal/sessionAgentCatalog";
import type { SessionLauncher } from "../terminal/sessionLauncher";
import type { SessionLog } from "../terminal/sessionLog";
import type { WorkBaseService } from "../worktrees/workBaseService";
import type { WorkCodeService } from "../worktrees/workCodeService";
import type { RegressionMessenger } from "./regressionStepOpen";
import type { CycleStepRole } from "./reviewCycleTypes";
import type { ReviewContractSource } from "./reviewDirectContract";
import type { ReviewStepFailure } from "./reviewStepFailure";

export type ReviewStepOpenDeps = { cycles: Pick<ReviewCycleWorkerDao, "setSession" | "openRound" | "previousReportPath" | "roundVerdict" | "transition" | "sessionTurn">; messenger: RegressionMessenger; batches?: Pick<ReviewFixBatchDao, "runningBatch" | "listLabels" | "replaceRunningBatchSession" | "setLabelSession">; launcher: Pick<SessionLauncher, "launch">; failure: Pick<ReviewStepFailure, "failOpen">; code: Pick<WorkCodeService, "current">; base?: WorkBaseService; hostId: string; now: () => Date; log: SessionLog; contracts?: ReviewContractSource };
export type ReviewStepOpenInput = { cycle: ReviewCycleRecord; role: CycleStepRole; reportPath: string; prompt?: string; choice?: AgentChoice };
