import type { CriteriaRecord } from "../../database/dao/criteriaDao";
import type { ExecutionReviewRecord } from "../../database/dao/executionReviewDao";
import type { TerminalSessionRecord } from "../../database/dao/terminalSessionDao";
import { reportPathFor } from "./executionReviewBlock";
import { reviewRequestPrompt } from "./executionReviewPrompts";
import { ExecutionReviewerSession, isLiveSession } from "./executionReviewerSession";
import { reviewLogFields, type ExecutionReviewDeps } from "./executionReviewStepTypes";

type RequestInput = { review: ExecutionReviewRecord; round: number };
type Request = { session: TerminalSessionRecord; criteria: CriteriaRecord; prompt: string };

export class ExecutionReviewRoundStart {
  constructor(private readonly deps: ExecutionReviewDeps, private readonly reviewers: ExecutionReviewerSession) {}

  async start(review: ExecutionReviewRecord) {
    const request = await this.request({ review, round: review.round + 1 });
    if (!request) return;
    const reviewerSession = await this.liveReviewerSession(review);
    const deliverTo = review.reviewer.mode === "same" ? review.executionSessionId : reviewerSession?.id;
    const messages = deliverTo ? [{ sessionId: deliverTo, content: request.prompt }] : [];
    const started = await this.deps.reviews.startRound({ reviewId: review.id, effects: { at: this.deps.now(), messages, endSessionIds: [] } });
    if (!started) return;
    this.deps.log.info("execution_review.round_started", reviewLogFields(started));
    if (!deliverTo) await this.reviewers.open({ review: started, ...request });
  }

  async reopenReviewer(review: ExecutionReviewRecord) {
    const request = await this.request({ review, round: review.round });
    if (request) await this.reviewers.open({ review, ...request });
  }

  private async liveReviewerSession(review: ExecutionReviewRecord) {
    if (review.reviewer.mode === "same" || !review.reviewerSessionId) return null;
    const session = await this.deps.sessions.findById(review.reviewerSessionId);
    return isLiveSession(session) ? session : null;
  }

  private async request({ review, round }: RequestInput): Promise<Request | null> {
    const session = await this.deps.sessions.findById(review.executionSessionId);
    if (!session) return null;
    const criteria = await this.deps.criteria.findApprovedForDecision(session.planningDecisionId);
    if (!criteria) return null;
    const criteriaContent = await this.deps.criteria.capturedContent(criteria) ?? "";
    const prompt = reviewRequestPrompt({ criteriaPath: criteria.path, criteriaVersion: criteria.artifactVersion, criteriaContent, round, reportPath: reportPathFor(criteria.path) });
    return { session, criteria, prompt };
  }
}
