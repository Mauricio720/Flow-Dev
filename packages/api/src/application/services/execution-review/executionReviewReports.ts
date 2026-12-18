import type { ExecutionReviewRecord } from "../../database/dao/executionReviewDao";
import type { RefusalReason } from "./executionReviewBlock";
import { ExecutionReviewCapture } from "./executionReviewCapture";
import { refusalPrompt } from "./executionReviewPrompts";
import { ExecutionReviewRoundRecorder } from "./executionReviewRoundRecord";
import type { ExecutionReviewRoundStart } from "./executionReviewRoundStart";
import { isLiveSession, reviewerSessionEnded, type ExecutionReviewerSession } from "./executionReviewerSession";
import { reviewLogFields, type ExecutionReviewDeps } from "./executionReviewStepTypes";

type ReportsInput = { deps: ExecutionReviewDeps; reviewers: ExecutionReviewerSession; starts: ExecutionReviewRoundStart };

export class ExecutionReviewReports {
  private readonly capture: ExecutionReviewCapture;
  private readonly recorder: ExecutionReviewRoundRecorder;
  private readonly deps: ExecutionReviewDeps;
  private readonly reviewers: ExecutionReviewerSession;
  private readonly starts: ExecutionReviewRoundStart;

  constructor(input: ReportsInput) {
    ({ deps: this.deps, reviewers: this.reviewers, starts: this.starts } = input);
    this.capture = new ExecutionReviewCapture(input.deps);
    this.recorder = new ExecutionReviewRoundRecorder(input.deps);
  }

  async read(review: ExecutionReviewRecord) {
    const target = await this.reviewers.target(review);
    if (reviewerSessionEnded(review, target)) return this.starts.reopenReviewer(review);
    if (!isLiveSession(target)) return;
    const text = await this.deps.reviews.pendingReportText(target.id);
    if (!text) return this.refuseMissingBlock(review, target.id);
    const session = await this.deps.sessions.findById(review.executionSessionId);
    const criteria = session ? await this.deps.criteria.findApprovedForDecision(session.planningDecisionId) : null;
    if (!session || !criteria) return;
    const result = await this.capture.read({ review, targetId: target.id, criteria, text });
    if ("refusal" in result) return this.refuse({ review, targetId: target.id, reason: result.refusal });
    await this.recorder.record({ review, session, criteria, captured: result.captured });
  }

  private async refuseMissingBlock(review: ExecutionReviewRecord, targetId: string) {
    if (!await this.deps.reviews.endedTurnWithoutReport(targetId)) return;
    await this.refuse({ review, targetId, reason: "block_format" });
  }

  private async refuse(input: { review: ExecutionReviewRecord; targetId: string; reason: RefusalReason }) {
    await this.deps.messages.insertUserMessage({ sessionId: input.targetId, content: refusalPrompt(input.reason), requestKey: crypto.randomUUID() });
    this.deps.log.info("execution_review.report_refused", reviewLogFields(input.review, { reason: input.reason }));
  }
}
