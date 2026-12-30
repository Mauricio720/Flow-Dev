import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ReviewStage, ReviewVerdict } from "./reviewCycleTypes";
import type { QaStage } from "./cycleProfiles/qaStageValidation";
import type { CycleTurnDeps } from "./cycleTurnTypes";
import { TaskError } from "../tasks/taskErrors";
import { regressionRole, reviewRole } from "./cycleProfiles/engineProfile";
import { qaProfile } from "./cycleProfiles/qaProfile";
import { reviewProfile } from "./cycleProfiles/reviewProfile";
import { regressionProfile } from "./cycleProfiles/regressionProfile";
import type { RegressionStage } from "./cycleProfiles/regressionStageValidation";

export function turnTransition(cycle: ReviewCycleRecord, stage: ReviewStage | QaStage | RegressionStage) {
  const position = { state: cycle.state, role: cycle.stepRole, round: cycle.round };
  if (cycle.kind === "qa") return qaProfile.rules.applyStage(position, stage as QaStage);
  if (cycle.kind === "regression") return regressionProfile.rules.applyStage({ ...position, role: regressionRole(position.role) }, regressionStage(stage));
  return reviewProfile.rules.applyStage({ ...position, role: reviewRole(position.role) }, reviewStage(stage));
}

function reviewStage(stage: ReviewStage | QaStage | RegressionStage): ReviewStage {
  if (stage === "execute" || stage === "aprovada" || stage === "ressalvas" || stage === "review") return stage;
  throw new TaskError("review_action_invalid");
}

function regressionStage(stage: ReviewStage | QaStage | RegressionStage): RegressionStage {
  if (stage === "aprovada" || stage === "quebras" || stage === "bloqueada" || stage === "regressao" || stage === "integrada") return stage;
  throw new TaskError("review_action_invalid");
}

export function loadReviewTurn(deps: CycleTurnDeps, cycle: ReviewCycleRecord, turn: NonNullable<Awaited<ReturnType<CycleTurnDeps["cycles"]["sessionTurn"]>>>) {
  return cycle.kind === "qa" ? deps.loader.qa(cycle, turn) : deps.loader.review(cycle, turn);
}

export async function recordCycleRound(deps: CycleTurnDeps, input: { cycle: ReviewCycleRecord; checkoutPath: string; reportPath: string; reportVersionId: string | null; verdict: ReviewVerdict; at: Date }) {
  const { cycle, reportPath, reportVersionId, verdict, at } = input;
  if (cycle.kind === "qa") {
    await deps.recorder.record({ ...input, sessionId: cycle.reviewSessionId! });
    return deps.documents?.reportRecorded({ cycle, reportVersionId });
  }
  if (!reportVersionId) throw new Error("Review report version missing");
  await deps.cycles.openRound({ cycleId: cycle.id, number: cycle.round, reviewSessionId: cycle.reviewSessionId, executeSessionId: cycle.executeSessionId });
  await deps.cycles.recordReview({ cycleId: cycle.id, number: cycle.round, verdict, reportPath, reportVersionId, reviewSessionId: cycle.reviewSessionId!, reviewedAt: at });
}
