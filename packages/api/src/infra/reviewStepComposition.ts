import { ReviewCycleFinisher } from "../application/services/review/reviewCycleFinisher";
import { ReviewCycleStep } from "../application/services/review/reviewCycleStep";
import { ReviewMessenger } from "../application/services/review/reviewMessenger";
import { ReviewStageLoader } from "../application/services/review/reviewStageLoader";
import { ReviewStepActions } from "../application/services/review/reviewStepActions";
import { ReviewStepFailure } from "../application/services/review/reviewStepFailure";
import { ReviewStepGuards } from "../application/services/review/reviewStepGuards";
import { ReviewStepOpen } from "../application/services/review/reviewStepOpen";
import { QaStepTurn } from "../application/services/review/qaStepTurn";
import { ReviewStepTurn } from "../application/services/review/reviewStepTurn";
import { SystemMessageSender } from "../application/services/terminal/systemMessageSender";
import { FsCheckoutFileReader } from "./terminal/fsCheckoutFileReader";
import type { WorkerParts } from "./sessionWorkerParts";
import { DrizzleReviewContractSource } from "./database/dao/review/drizzleReviewContractSource";
import { QaImageCapture } from "../application/services/review/qaImageCapture";
import { QaRoundRecorder } from "../application/services/review/qaRoundRecorder";
import { DrizzleQaImageDao } from "./database/dao/review/drizzleQaImageDao";
import { DrizzleReviewFixBatchDao } from "./database/dao/review/drizzleReviewFixBatchDao";
import { ReviewFixBatches } from "../application/services/review/reviewFixBatches";
import { ReviewStepBatchTurn } from "../application/services/review/reviewStepBatchTurn";
import { DrizzleQaContentDao } from "./database/dao/review/drizzleQaContentDao";
import { DrizzleReviewAutoFixDao } from "./database/dao/review/drizzleReviewAutoFixDao";
import { CaveatsAutoFix } from "../application/services/review/caveatsAutoFix";
import { createWorkCodeService } from "./workCodeComposition";
import { RegressionStageLoader } from "../application/services/review/regressionStageLoader";
import { RegressionStepTurn } from "../application/services/review/regressionStepTurn";
import { createWorkDocumentRounds } from "./workDocumentComposition";
import { RegressionStepActions } from "../application/services/review/regressionStepActions";
import { DrizzleAutomationDao } from "./database/dao/automation/drizzleAutomationDao";
import { createWorkBaseService, createWorkBaseResolution } from "./workBaseComposition";
import { AbandonedIntegrations } from "../application/services/review/abandonedIntegrations";
import { DrizzleBaseIntegrationDao } from "./database/dao/worktrees/drizzleBaseIntegrationDao";
import { IntegrationRestart } from "../application/services/review/integrationRestart";

export function buildIntegrationRestart(parts: WorkerParts) {
  const messages = new SystemMessageSender({ messages: parts.messages });
  return new IntegrationRestart({ cycles: parts.reviewCycles, messages, ...parts.identity });
}

export function buildReviewStep(parts: WorkerParts) {
  const { identity, log, now, recorder, notifications } = parts;
  const contracts = new DrizzleReviewContractSource(parts.database);
  const batches = new DrizzleReviewFixBatchDao(parts.database);
  const code = createWorkCodeService(parts.database);
  const base = createWorkBaseService(parts.database, identity.hostId);
  const resolution = createWorkBaseResolution(parts.database, identity.hostId);
  const failure = new ReviewStepFailure({ cycles: parts.reviewCycles, batches, now, log, notifications });
  const messenger = new ReviewMessenger({ messages: new SystemMessageSender({ messages: parts.messages }), now, log, contracts });
  const open = new ReviewStepOpen({ cycles: parts.reviewCycles, messenger, batches, launcher: parts.reviewLauncher, failure, code, base, hostId: identity.hostId, now, log, contracts });
  const finisher = new ReviewCycleFinisher({ cycles: parts.reviewCycles, batches, controls: parts.control, log });
  const files = new FsCheckoutFileReader();
  const loader = new ReviewStageLoader({ cycles: parts.reviewCycles, files, captureStop: (sessionId, extra) => recorder.captureStop(sessionId, extra) });
  const regressionLoader = new RegressionStageLoader({ cycles: parts.reviewCycles, files, integrations: new DrizzleBaseIntegrationDao(parts.database), captureStop: (sessionId, extra) => recorder.captureStop(sessionId, extra) });
  const images = new QaImageCapture({ files, images: new DrizzleQaImageDao(parts.database) });
  const qaRoundRecorder = new QaRoundRecorder({ cycles: parts.reviewCycles, bugs: new DrizzleQaContentDao(parts.database), images, log });
  const roundLimit = new DrizzleAutomationDao(parts.database);
  const autoFix = new CaveatsAutoFix(new DrizzleReviewAutoFixDao(parts.database), roundLimit);
  const documents = createWorkDocumentRounds(parts.database, identity.hostId);
  const qa = new QaStepTurn({ cycles: parts.reviewCycles, roundLimit, loader, recorder: qaRoundRecorder, open, messenger, finisher, now, log, notifications, autoFix, documents });
  const fixes = new ReviewFixBatches({ reports: parts.reviewCycles, batches, open, messenger, log, now });
  const batchTurn = new ReviewStepBatchTurn({ cycles: parts.reviewCycles, loader, fixes, now });
  const turn = new ReviewStepTurn({ cycles: parts.reviewCycles, roundLimit, loader, batchTurn, qa, open, messenger, finisher, fixes, now, log, notifications, autoFix, documents });
  const regression = new RegressionStepTurn({ cycles: parts.reviewCycles, loader: regressionLoader, finisher, messenger, open, base, resolution, now, log, notifications, documents });
  const abandoned = new AbandonedIntegrations({ integrations: new DrizzleBaseIntegrationDao(parts.database), resolution, hostId: identity.hostId });
  const regressionActions = new RegressionStepActions({ cycles: parts.reviewCycles, open, messenger, code, base, finish: (cycle, at) => finisher.finish(cycle, at), now, log });
  const guards = new ReviewStepGuards({ cycles: parts.reviewCycles, claims: parts.reviewClaims, planning: parts.sessions, taskSets: parts.reviewTaskSets, finish: (cycle, at, reason) => finisher.finish(cycle, at, reason), now });
  const actions = new ReviewStepActions({ cycles: parts.reviewCycles, batches, fixes, open, messenger, finish: (cycle, at) => finisher.finish(cycle, at), now, regression: regressionActions });
  return new ReviewCycleStep({ cycles: parts.reviewCycles, open, actions, guards, failure, turn, regression, abandoned, hostId: identity.hostId, log });
}
