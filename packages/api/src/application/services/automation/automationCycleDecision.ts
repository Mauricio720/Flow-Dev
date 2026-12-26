import { freshAttempt, pause, resumedAfter, retryRequest, type AutomationDecision, type DecisionInput } from "./automationDecisionTypes";
import { caveatsReason, roundLimitReason, stageFailureReason, stageStoppedReason } from "./automationPauseReasons";
import type { CycleSituation } from "./automationSituationTypes";
import type { AutomationStage } from "./automationTypes";

const PASSED_STATES = ["approved", "accepted"];
const INVALID_STAGE_REASON = "A etapa deixou de ser válida.";

export function decideReview(input: DecisionInput, stage: "review" | "qa"): AutomationDecision {
  const cycle = stage === "review" ? input.situation.review : input.situation.qa;
  if (!cycle || mustRestart(input, stage, cycle)) return { kind: "start", stage };
  if (cycle.state === "stopped") return stoppedCycle(stage, cycle);
  if (cycle.state === "approved") return { kind: "request", stage, action: "accept" };
  if (cycle.state === "caveats") return input.rules.acceptCaveats ? { kind: "request", stage, action: "accept" } : pause(stage, "caveats", caveatsReason(stage));
  return cycle.state === "failed" ? decideFailedCycle(input, stage, cycle) : { kind: "wait" };
}

function mustRestart(input: DecisionInput, stage: "review" | "qa", cycle: CycleSituation) {
  if (cycle.state === "stopped") return resumedAfter(input, cycle.endedAt ?? cycle.updatedAt);
  if (stage === "review") return cycle.state === "accepted" && cycle.partial;
  return PASSED_STATES.includes(cycle.state) && qaPredatesReview(cycle.startedAt, input.situation.review?.endedAt ?? null);
}

function qaPredatesReview(qaStartedAt: Date, reviewEndedAt: Date | null) {
  return reviewEndedAt !== null && qaStartedAt <= reviewEndedAt;
}

export function stoppedCycle(stage: AutomationStage, cycle: CycleSituation) {
  if (cycle.endedByOperator) return pause(stage, "stage_stopped", stageStoppedReason(stage));
  return pause(stage, "work_changed", cycle.stopReason ?? INVALID_STAGE_REASON);
}

export function decideFailedCycle(input: DecisionInput, stage: AutomationStage, cycle: CycleSituation): AutomationDecision {
  if (freshAttempt(input, cycle.updatedAt ?? cycle.endedAt)) return retryRequest(stage);
  if (cycle.usageLimited) return pause(stage, "usage_limit", stageFailureReason(stage, cycle.usageLimited));
  if (cycle.failureCode === "round_limit") return pause(stage, "round_limit", roundLimitReason(stage, input.rules.roundLimit));
  if (cycle.endedByOperator) return pause(stage, "stage_stopped", stageStoppedReason(stage));
  if (input.retries === 0) return retryRequest(stage);
  return pause(stage, "stage_failed", stageFailureReason(stage, cycle.failure));
}
