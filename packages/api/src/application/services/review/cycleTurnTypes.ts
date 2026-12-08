import type { ReviewCycleWorkerDao } from "../../database/dao/reviewCycleWorkerDao";
import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { SessionLog } from "../terminal/sessionLog";
import type { ReviewCycleFinisher } from "./reviewCycleFinisher";
import type { ReviewMessenger } from "./reviewMessenger";
import type { ReviewStageLoader } from "./reviewStageLoader";
import type { ReviewStepOpen } from "./reviewStepOpen";
import type { QaRoundRecorder } from "./qaRoundRecorder";

export type CycleTurnDeps = { cycles: Pick<ReviewCycleWorkerDao, "sessionTurn" | "openRound" | "recordReview" | "recordExecution" | "previousReportPath" | "reportContentVersion" | "transition">; loader: Pick<ReviewStageLoader, "qa" | "review" | "execution">; recorder: Pick<QaRoundRecorder, "record">; open: Pick<ReviewStepOpen, "open">; messenger: Pick<ReviewMessenger, "send">; finisher: Pick<ReviewCycleFinisher, "finish">; now: () => Date; log: SessionLog };
export type CycleHandover = { cycle: ReviewCycleRecord; reportPath: string; at: Date };
