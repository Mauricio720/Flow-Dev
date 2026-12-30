import type { AutomationSituation, ExecutionSituation, RegressionSituation } from "./automationSituationTypes";
import type { AutomationStage } from "./automationTypes";

export const DIRECT_OPEN_STATES = ["implementing", "reviewing", "fixing"];
export const DIRECT_PASSED_STATES = ["approved", "accepted"];
const HALTED_SESSION_STATUSES = ["interrupted", "ended", "launch_failed"];
const WORKING_CYCLE_STATES = ["reviewing", "executing"];
const UNFINISHED_CYCLE_STATES = ["caveats", "failed"];

export function directPassed(execution: ExecutionSituation) {
  return DIRECT_PASSED_STATES.includes(execution.state);
}

export function directOpen(execution: ExecutionSituation) {
  return DIRECT_OPEN_STATES.includes(execution.state);
}

export function executionHalted(execution: ExecutionSituation) {
  return Boolean(execution.usageLimited || execution.interruptedByOperatorAt) || HALTED_SESSION_STATUSES.includes(execution.sessionStatus ?? "");
}

export function awaitsPlanResume(execution: ExecutionSituation, resumedAt: Date | null | undefined) {
  return Boolean(resumedAt && execution.planPausedAt && resumedAt >= execution.planPausedAt);
}

export function stageWorking(stage: AutomationStage, situation: AutomationSituation) {
  if (stage === "execution") return situation.execution.planRunning || directOpen(situation.execution) && !executionHalted(situation.execution);
  if (stage === "publication") return situation.publication?.state === "publishing";
  return WORKING_CYCLE_STATES.includes(cycleOf(stage, situation)?.state ?? "");
}

export function stageAlreadyOpen(stage: AutomationStage, situation: AutomationSituation, since: Date | null) {
  if (stage === "execution") return situation.execution.planRunning || directOpen(situation.execution);
  if (stageWorking(stage, situation)) return true;
  if (stage === "publication") return false;
  const cycle = cycleOf(stage, situation);
  if (!cycle || since && cycle.startedAt <= since) return false;
  return UNFINISHED_CYCLE_STATES.includes(cycle.state) || cycle.state === "approved" && stage !== "regression";
}

export function cycleOf(stage: AutomationStage, situation: AutomationSituation) {
  if (stage === "review") return situation.review;
  if (stage === "qa") return situation.qa;
  return stage === "regression" ? situation.regression : null;
}

export function isRegressionRerun(regression: RegressionSituation | null, baseConflict = false) {
  if (!regression) return false;
  if (baseConflict) return DIRECT_PASSED_STATES.includes(regression.state);
  return regression.code !== "current" && DIRECT_PASSED_STATES.includes(regression.state);
}
