import type { ExecutionReviewDao, ExecutionReviewRecord, ExecutionReviewRoundRecord } from "../../database/dao/executionReviewDao";
import type { TerminalSessionRecord } from "../../database/dao/terminalSessionDao";
import type { SessionControlAuthorization } from "../terminal/sessionControlAuthorization";
import { TaskError } from "../tasks/taskErrors";
import { readExecutionReviewReport, type BlockedReason } from "./executionReviewReport";
import { toExecutionReviewView, type ExecutionReviewView } from "./executionReviewView";
import type { RoundLimitReader } from "../automation/roundLimit";

export type ReaderScope = { projectId: string; taskId: string; actorId: string };
export type ExecutionReviewReaderDeps = { reviews: ExecutionReviewDao; sessions: { findById(sessionId: string): Promise<TerminalSessionRecord | null> }; control: Pick<SessionControlAuthorization, "requireOwn">; roundLimit?: RoundLimitReader };

export class ExecutionReviewReader {
  constructor(private readonly deps: ExecutionReviewReaderDeps) {}

  async forTask(scope: ReaderScope): Promise<ExecutionReviewView> {
    const review = await this.deps.reviews.findLatestForTask(scope.taskId);
    if (!review) return null;
    const session = await this.deps.sessions.findById(review.executionSessionId);
    if (session?.projectId !== scope.projectId) return null;
    return this.view(review, scope);
  }

  async view(review: ExecutionReviewRecord, scope: ReaderScope) {
    const rounds = await this.deps.reviews.listRounds(review.id);
    const [reasons, canDecide, roundLimit] = await Promise.all([this.blockedReasons(rounds), this.canDecide(review, scope), this.deps.roundLimit?.roundLimitFor(review.taskId) ?? null]);
    return toExecutionReviewView({ review, rounds, reasons, canDecide, roundLimit });
  }

  private async blockedReasons(rounds: ExecutionReviewRoundRecord[]) {
    const reasons = new Map<string, BlockedReason[]>();
    for (const round of rounds.filter((item) => item.blocked > 0)) {
      const content = await this.deps.reviews.reportContent(round.reportArtifactId, round.reportVersion);
      const reading = content ? readExecutionReviewReport(content) : null;
      if (reading && "blockedReasons" in reading) reasons.set(round.id, reading.blockedReasons);
    }
    return reasons;
  }

  private async canDecide(review: ExecutionReviewRecord, scope: ReaderScope) {
    try {
      await this.deps.control.requireOwn({ ...scope, sessionId: review.executionSessionId });
      return true;
    } catch (error) {
      if (error instanceof TaskError && ["session_control_denied", "work_on_other_machine"].includes(error.reason)) return false;
      throw error;
    }
  }
}
