import { ReviewCycleFinisher } from "../application/services/review/reviewCycleFinisher";
import { ReviewCycleStep } from "../application/services/review/reviewCycleStep";
import { ReviewMessenger } from "../application/services/review/reviewMessenger";
import { ReviewStageLoader } from "../application/services/review/reviewStageLoader";
import { ReviewStepActions } from "../application/services/review/reviewStepActions";
import { ReviewStepFailure } from "../application/services/review/reviewStepFailure";
import { ReviewStepGuards } from "../application/services/review/reviewStepGuards";
import { ReviewStepOpen } from "../application/services/review/reviewStepOpen";
import { ReviewStepTurn } from "../application/services/review/reviewStepTurn";
import { SystemMessageSender } from "../application/services/terminal/systemMessageSender";
import { FsCheckoutFileReader } from "./terminal/fsCheckoutFileReader";
import type { WorkerParts } from "./sessionWorkerParts";
import { DrizzleReviewContractSource } from "./database/dao/review/drizzleReviewContractSource";
import { DrizzleReviewFixBatchDao } from "./database/dao/review/drizzleReviewFixBatchDao";
import { ReviewFixBatches } from "../application/services/review/reviewFixBatches";
import { ReviewStepBatchTurn } from "../application/services/review/reviewStepBatchTurn";

export function buildReviewStep(parts: WorkerParts) {
  const { identity, log, now, recorder, notifications } = parts;
  const contracts = new DrizzleReviewContractSource(parts.database);
  const batches = new DrizzleReviewFixBatchDao(parts.database);
  const failure = new ReviewStepFailure({ cycles: parts.reviewCycles, batches, now, log, notifications });
  const open = new ReviewStepOpen({ cycles: parts.reviewCycles, batches, launcher: parts.reviewLauncher, failure, hostId: identity.hostId, now, log, contracts });
  const messenger = new ReviewMessenger({ messages: new SystemMessageSender({ messages: parts.messages }), now, log, contracts });
  const finisher = new ReviewCycleFinisher({ cycles: parts.reviewCycles, batches, controls: parts.control, log });
  const loader = new ReviewStageLoader({ cycles: parts.reviewCycles, files: new FsCheckoutFileReader(), captureStop: (sessionId, extra) => recorder.captureStop(sessionId, extra) });
  const fixes = new ReviewFixBatches({ reports: parts.reviewCycles, batches, open, messenger, log, now });
  const batchTurn = new ReviewStepBatchTurn({ cycles: parts.reviewCycles, loader, fixes, now });
  const turn = new ReviewStepTurn({ cycles: parts.reviewCycles, loader, batchTurn, open, messenger, finisher, fixes, now, log, notifications });
  const guards = new ReviewStepGuards({ cycles: parts.reviewCycles, claims: parts.reviewClaims, planning: parts.sessions, taskSets: parts.reviewTaskSets, finish: (cycle, at, reason) => finisher.finish(cycle, at, reason), now });
  const actions = new ReviewStepActions({ cycles: parts.reviewCycles, batches, fixes, open, messenger, finish: (cycle, at) => finisher.finish(cycle, at), now });
  return new ReviewCycleStep({ cycles: parts.reviewCycles, open, actions, guards, failure, turn, hostId: identity.hostId, log });
}
