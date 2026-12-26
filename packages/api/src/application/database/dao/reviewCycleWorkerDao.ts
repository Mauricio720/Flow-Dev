import type { ReviewCycleRecord } from "./reviewCycleDao";
import type { CycleStepRole, ReviewAction, ReviewCycleState, ReviewVerdict } from "../../services/review/reviewCycleTypes";
import type { TerminalSessionStatus } from "../../terminal/terminalSessionStatus";
import type { NewQaImage } from "./qaImageDao";
import type { ReviewFixBatchRow } from "./reviewFixBatchDao";

export type ReviewCycleNext = { state: ReviewCycleState; stepRole: CycleStepRole; round: number; stepStartedAt: Date | null; codeTree?: string | null; endedBy?: string | null; endedAt?: Date | null; failure?: string | null; failureCode?: "round_limit" | null; stopReason?: string | null; attempt?: number; reviewSessionId?: string | null; executeSessionId?: string | null };
export type ReviewSessionTurn = { taskId: string; projectId: string; checkoutPath: string; status: TerminalSessionStatus; interruptRequestedAt: Date | null; endRequestedAt: Date | null; endedAt: Date | null; launchFailedAt: Date | null; launchError: string | null; lastSignalAt: Date; lastTurnEndedAt: Date | null; usageLimitNote: { content: string; at: Date } | null; accountChanged: boolean; pending: boolean; edits: { sessionId: string; path: string; at: Date }[] };

export interface ReviewCycleWorkerDao {
  listForHost(hostId: string): Promise<ReviewCycleRecord[]>;
  setSession(input: { cycleId: string; role: CycleStepRole; sessionId: string; stepStartedAt: Date }): Promise<ReviewCycleRecord | null>;
  transition(input: { cycleId: string; revision: number; next: ReviewCycleNext }): Promise<ReviewCycleRecord | null>;
  openRound(input: { cycleId: string; number: number; reviewSessionId: string | null; executeSessionId: string | null }): Promise<void>;
  recordReview(input: { cycleId: string; number: number; verdict: ReviewVerdict; reportPath: string; reportVersionId: string | null; reviewSessionId: string; reviewedAt: Date; images?: NewQaImage[] }): Promise<void>;
  recordExecution(input: { cycleId: string; number: number; executeSessionId: string; executedAt: Date }): Promise<void>;
  clearPending(input: { cycleId: string; revision: number; at: Date }): Promise<ReviewCycleRecord | null>;
  sessionTurn(sessionId: string): Promise<ReviewSessionTurn | null>;
  previousReportPath(input: { cycleId: string; round: number }): Promise<string | null>;
  previousReportPaths(input: { cycleId: string; round: number }): Promise<string[]>;
  reportVersionId(input: { taskId: string; path: string }): Promise<string | null>;
  reportContentVersion(versionId: string): Promise<string | null>;
  roundId(input: { cycleId: string; number: number }): Promise<string | null>;
  reportVersionContent(input: { taskId: string; reportVersionId: string }): Promise<string | null>;
  runningBatch(cycleId: string): Promise<ReviewFixBatchRow | null>;
  roundVerdict(input: { cycleId: string; number: number }): Promise<ReviewVerdict | null>;
  roundReviewReport(input: { cycleId: string; number: number }): Promise<{ reportPath: string; reportVersionId: string; verdict: ReviewVerdict } | null>;
  activeSessionIds(cycleId: string): Promise<string[]>;
}

export type ReviewPendingAction = ReviewAction;
