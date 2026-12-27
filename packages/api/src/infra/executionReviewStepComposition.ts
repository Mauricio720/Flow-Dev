import { createWorkDocumentRounds } from "./workDocumentComposition";
import { ExecutionReviewStep } from "../application/services/execution-review/executionReviewStep";
import { DrizzleExecutionReviewDao } from "./database/dao/execution-review/drizzleExecutionReviewDao";
import { DrizzleCriteriaDao } from "./database/dao/terminal/drizzleCriteriaDao";
import { DrizzleAutomationDao } from "./database/dao/automation/drizzleAutomationDao";
import type { WorkerParts } from "./sessionWorkerParts";

const REPORT_CAPTURE_SKILL = "execution-review";

export function buildExecutionReviewStep(parts: WorkerParts) {
  const { database, identity, log, now, recorder, notifications } = parts;
  return new ExecutionReviewStep({ reviews: new DrizzleExecutionReviewDao(database), sessions: parts.sessions, criteria: new DrizzleCriteriaDao(database), messages: parts.messages, launcher: parts.reviewLauncher, controls: parts.control, roundLimit: new DrizzleAutomationDao(database), capture: (sessionId, path) => recorder.captureStop(sessionId, [{ path, skill: REPORT_CAPTURE_SKILL }]), notifications, documents: createWorkDocumentRounds(database, identity.hostId), hostId: identity.hostId, now, log });
}
