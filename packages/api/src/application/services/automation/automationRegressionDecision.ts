import { decideFailedCycle, stoppedCycle } from "./automationCycleDecision";
import { pause, resumedAfter, type AutomationDecision, type DecisionInput } from "./automationDecisionTypes";
import { roundLimitReason } from "./automationPauseReasons";
import type { RegressionSituation } from "./automationSituationTypes";
import { DIRECT_PASSED_STATES, isRegressionRerun } from "./automationStageState";

const RERUN_LIMIT = 1;
const CHANGED_AGAIN_REASON = "O código mudou de novo depois da Regressão.";
const UNKNOWN_CODE_REASON = "Não foi possível conferir se o código mudou depois da Regressão.";

export function decideRegression(input: DecisionInput): AutomationDecision {
  const cycle = input.situation.regression;
  if (!cycle || restartsStopped(input, cycle)) return { kind: "start", stage: "regression" };
  if (cycle.state === "stopped") return stoppedCycle("regression", cycle);
  if (DIRECT_PASSED_STATES.includes(cycle.state)) return afterPassed(input, cycle);
  if (cycle.state === "failed") return decideFailedCycle(input, "regression", cycle);
  if (cycle.state !== "caveats") return { kind: "wait" };
  if (cycle.round >= input.rules.roundLimit) return pause("regression", "round_limit", roundLimitReason("regression", input.rules.roundLimit));
  return { kind: "request", stage: "regression", action: "fix" };
}

export function rerunsExhausted(input: DecisionInput) {
  return input.regressionReruns >= RERUN_LIMIT && isRegressionRerun(input.situation.regression, Boolean(input.situation.baseConflict));
}

export function rerunPause(input: DecisionInput) {
  const files = input.situation.baseConflict?.files;
  const reason = files?.length ? `A base conflitou novamente nos arquivos: ${files.join(", ")}.` : input.situation.regression?.code === "unknown" ? UNKNOWN_CODE_REASON : CHANGED_AGAIN_REASON;
  return pause("regression", "stage_failed", reason);
}

function restartsStopped(input: DecisionInput, cycle: RegressionSituation) {
  return cycle.state === "stopped" && resumedAfter(input, cycle.endedAt ?? cycle.updatedAt);
}

function afterPassed(input: DecisionInput, cycle: RegressionSituation): AutomationDecision {
  if (cycle.code === "current") return { kind: "start", stage: "publication" };
  return rerunsExhausted(input) ? rerunPause(input) : { kind: "start", stage: "regression" };
}
