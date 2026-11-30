import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ReviewStage, ReviewRole, ReviewVerdict } from "./reviewCycleTypes";
import type { QaStage } from "./cycleProfiles/qaStageValidation";
import type { CycleTurnDeps } from "./cycleTurnTypes";
import { qaProfile } from "./cycleProfiles/qaProfile";
import { reviewProfile } from "./cycleProfiles/reviewProfile";

export function turnTransition(cycle: ReviewCycleRecord, stage: ReviewStage | QaStage) {
  const position = { state: cycle.state, role: cycle.stepRole, round: cycle.round };
  if (cycle.kind === "qa") return qaProfile.rules.applyStage(position, stage as QaStage);
  return reviewProfile.rules.applyStage({ ...position, role: position.role as ReviewRole }, stage as ReviewStage);
}

export function loadReviewTurn(deps: CycleTurnDeps, cycle: ReviewCycleRecord, turn: NonNullable<Awaited<ReturnType<CycleTurnDeps["cycles"]["sessionTurn"]>>>) {
  return cycle.kind === "qa" ? deps.loader.qa(cycle, turn) : deps.loader.review(cycle, turn);
}

export async function recordCycleRound(deps: CycleTurnDeps, input: { cycle: ReviewCycleRecord; checkoutPath: string; reportPath: string; reportVersionId: string | null; verdict: ReviewVerdict; at: Date }) {
  const { cycle, reportPath, reportVersionId, verdict, at } = input;
  if (cycle.kind === "qa") return deps.recorder.record({ ...input, sessionId: cycle.reviewSessionId! });
  if (!reportVersionId) throw new Error("Review report version missing");
  await deps.cycles.openRound({ cycleId: cycle.id, number: cycle.round, reviewSessionId: cycle.reviewSessionId, executeSessionId: cycle.executeSessionId });
  await deps.cycles.recordReview({ cycleId: cycle.id, number: cycle.round, verdict, reportPath, reportVersionId, reviewSessionId: cycle.reviewSessionId!, reviewedAt: at });
}
