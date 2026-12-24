import type { CriteriaDao } from "../../database/dao/criteriaDao";
import type { ExecutionReviewDao, ExecutionReviewRecord, ReviewEffects } from "../../database/dao/executionReviewDao";
import type { TerminalSessionRecord } from "../../database/dao/terminalSessionDao";
import { TaskError } from "../tasks/taskErrors";
import type { SessionControlAuthorization } from "../terminal/sessionControlAuthorization";
import type { SessionLog } from "../terminal/sessionLog";
import { reportPathFor } from "./executionReviewBlock";
import { sessionsToEnd } from "./executionReviewOutcome";
import { fixRequestPrompt } from "./executionReviewPrompts";
import { isLiveSession } from "./executionReviewerSession";
import { reviewLogFields } from "./executionReviewStepTypes";

export type DecisionScope = { projectId: string; taskId: string; sessionId: string; actorId: string; requestKey: string };
export type GuideInput = DecisionScope & { guidance: string };
export type ExecutionReviewServiceDeps = {
  reviews: ExecutionReviewDao;
  control: Pick<SessionControlAuthorization, "requireOwn">;
  criteria: Pick<CriteriaDao, "findApprovedForDecision">;
  log: SessionLog;
  now: () => Date;
};

const BLOCKED_STATE = "blocked";

type Loaded = { session: TerminalSessionRecord; review: ExecutionReviewRecord };

export class ExecutionReviewService {
  constructor(private readonly deps: ExecutionReviewServiceDeps) {}

  async accept(input: DecisionScope) {
    const { review } = await this.load(input, "execution_review.accept");
    const effects: ReviewEffects = { at: this.deps.now(), messages: [], endSessionIds: sessionsToEnd(review) };
    return this.decide({ review, input, decision: "accept", guidance: null, effects });
  }

  async guide(input: GuideInput) {
    const { session, review } = await this.load(input, "execution_review.guide");
    if (review.state === BLOCKED_STATE && !isLiveSession(session)) throw new TaskError("session_not_active");
    const criteria = await this.deps.criteria.findApprovedForDecision(session.planningDecisionId);
    if (!criteria) throw new TaskError("execution_review_not_found");
    const content = fixRequestPrompt({ round: review.round, reportPath: reportPathFor(criteria.path), guidance: input.guidance });
    const effects: ReviewEffects = { at: this.deps.now(), messages: [{ sessionId: review.executionSessionId, content }], endSessionIds: [] };
    return this.decide({ review, input, decision: "guide", guidance: input.guidance, effects });
  }

  private async load(input: DecisionScope, action: string): Promise<Loaded> {
    const session = await this.deps.control.requireOwn({ projectId: input.projectId, taskId: input.taskId, sessionId: input.sessionId, actorId: input.actorId }, action);
    const review = await this.deps.reviews.findBySession(session.id);
    if (!review) throw new TaskError("execution_review_not_found");
    return { session, review };
  }

  private async decide(request: { review: ExecutionReviewRecord; input: DecisionScope; decision: "accept" | "guide"; guidance: string | null; effects: ReviewEffects }) {
    const { review, input, decision, guidance, effects } = request;
    const result = await this.deps.reviews.decide({ reviewId: review.id, decision, guidance, actorId: input.actorId, requestKey: input.requestKey, effects });
    if (result.outcome === "already_decided") throw new TaskError("execution_review_decided");
    if (!result.record) throw new TaskError("execution_review_not_found");
    if (result.outcome === "decided") this.deps.log.info(decision === "accept" ? "execution_review.accepted" : "execution_review.guided", reviewLogFields(result.record, { actorId: input.actorId }));
    return result.record;
  }
}
