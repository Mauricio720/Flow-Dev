import type { CriteriaRecord } from "../../database/dao/criteriaDao";
import type { ExecutionReviewRecord } from "../../database/dao/executionReviewDao";
import type { TerminalSessionRecord } from "../../database/dao/terminalSessionDao";
import type { CapturedRound } from "./executionReviewCapture";
import { outcomeEffects } from "./executionReviewOutcome";
import { nextStepForVerdict } from "./executionReviewRules";
import { reviewLogFields, type ExecutionReviewDeps } from "./executionReviewStepTypes";
import { reachedRoundLimit } from "../automation/roundLimit";

export type RecordRequest = { review: ExecutionReviewRecord; session: TerminalSessionRecord; criteria: CriteriaRecord; captured: CapturedRound };

const APPROVED_EVENT = "EV-23";
const BLOCKED_EVENT = "EV-24";

export class ExecutionReviewRoundRecorder {
  constructor(private readonly deps: ExecutionReviewDeps) {}

  async record({ review, session, criteria, captured }: RecordRequest) {
    const { counts, verdict } = captured.reading;
    const limit = await this.deps.roundLimit?.roundLimitFor(review.taskId) ?? null;
    const blockedByLimit = verdict === "pending" && reachedRoundLimit({ round: review.round, limit });
    const step = nextStepForVerdict(verdict, blockedByLimit);
    const effects = outcomeEffects({ review, step, reportPath: captured.reportPath, at: this.deps.now() });
    const report = { criteriaId: criteria.id, reportArtifactId: captured.report.artifactId, reportVersion: captured.report.version, verdict, ...counts };
    const recorded = await this.deps.reviews.recordRound({ reviewId: review.id, report, nextState: step.state, effects });
    if (!recorded) return;
    this.deps.log.info("execution_review.round_recorded", reviewLogFields(review, { verdict, ...counts }));
    await this.deps.documents?.reportRecorded({ cycle: { taskId: review.taskId, projectId: session.projectId }, reportVersionId: captured.report.versionId });
    await this.afterRecorded({ review, session, verdict, blockedByLimit });
  }

  private async afterRecorded({ review, session, verdict, blockedByLimit }: { review: ExecutionReviewRecord; session: TerminalSessionRecord; verdict: string; blockedByLimit: boolean }) {
    if (verdict === "pending" && !blockedByLimit) return;
    const approved = verdict === "approved";
    this.deps.log.info(approved ? "execution_review.approved" : "execution_review.blocked", reviewLogFields(review));
    const scope = { projectId: session.projectId, taskId: review.taskId };
    const refs = { reviewId: review.id, round: review.round };
    await this.deps.notifications?.record({ code: approved ? APPROVED_EVENT : BLOCKED_EVENT, ...scope, occurrence: `${review.id}:${review.round}`, refs });
  }
}
