import type { CriteriaDao } from "../../database/dao/criteriaDao";
import type { ExecutionReviewDao, ExecutionReviewRecord } from "../../database/dao/executionReviewDao";
import type { TerminalSessionDao } from "../../database/dao/terminalSessionDao";
import type { SessionControlDao, SessionMessageDao } from "../../terminal/sessionInteractionPorts";
import type { WorkNotificationRecorder } from "../notifications/workNotificationRecorder";
import type { SessionLauncher } from "../terminal/sessionLauncher";
import type { SessionLog, SessionLogFields } from "../terminal/sessionLog";
import type { WorkDocumentRounds } from "../work-documents/workDocumentRounds";
import type { RoundLimitReader } from "../automation/roundLimit";

export type ExecutionReviewDeps = {
  reviews: ExecutionReviewDao;
  sessions: Pick<TerminalSessionDao, "findById" | "findByRequestKey">;
  criteria: Pick<CriteriaDao, "findApprovedForDecision" | "capturedContent">;
  messages: Pick<SessionMessageDao, "insertUserMessage">;
  launcher: Pick<SessionLauncher, "launch">;
  controls: Pick<SessionControlDao, "requestEnd">;
  capture: (sessionId: string, path: string) => Promise<void>;
  notifications?: Pick<WorkNotificationRecorder, "record">;
  documents?: Pick<WorkDocumentRounds, "reportRecorded">;
  roundLimit?: RoundLimitReader;
  hostId: string;
  now: () => Date;
  log: SessionLog;
};

export function reviewLogFields(review: ExecutionReviewRecord, extra: SessionLogFields = {}): SessionLogFields {
  return { taskId: review.taskId, sessionId: review.executionSessionId, reviewId: review.id, round: review.round, ...extra };
}
