import type { ExecutionReviewRecord } from "../../database/dao/executionReviewDao";
import { errorFields } from "../terminal/sessionLog";
import type { TickStep } from "../terminal/sessionTickStep";
import { ExecutionReviewReports } from "./executionReviewReports";
import { ExecutionReviewRoundStart } from "./executionReviewRoundStart";
import { ExecutionReviewerSession } from "./executionReviewerSession";
import { reviewLogFields, type ExecutionReviewDeps } from "./executionReviewStepTypes";

export class ExecutionReviewStep implements TickStep {
  readonly name = "execution_review";
  private readonly starts: ExecutionReviewRoundStart;
  private readonly reports: ExecutionReviewReports;

  constructor(private readonly deps: ExecutionReviewDeps) {
    const reviewers = new ExecutionReviewerSession(deps);
    this.starts = new ExecutionReviewRoundStart(deps, reviewers);
    this.reports = new ExecutionReviewReports({ deps, reviewers, starts: this.starts });
  }

  async run() {
    await this.each(await this.deps.reviews.listEligibleForRound(this.deps.hostId), (review) => this.starts.start(review));
    await this.each(await this.deps.reviews.listReviewing(this.deps.hostId), (review) => this.reports.read(review));
    await this.endAbandonedReviewers();
  }

  private async endAbandonedReviewers() {
    for (const sessionId of await this.deps.reviews.listAbandonedReviewerSessionIds(this.deps.hostId)) {
      if (await this.deps.controls.requestEnd(sessionId, this.deps.now())) this.deps.log.info("execution_review.reviewer_ended", { sessionId });
    }
  }

  private async each(reviews: ExecutionReviewRecord[], handle: (review: ExecutionReviewRecord) => Promise<void>) {
    for (const review of reviews) {
      try {
        await handle(review);
      } catch (error) {
        this.deps.log.error("execution_review.step_failed", reviewLogFields(review, errorFields(error)));
      }
    }
  }
}
