import type { AutomationConfig, AutomationStage } from "./automationTypes";
import type { AutomationSituation, CycleSituation } from "./automationSituationTypes";
import { directPassed } from "./automationStageState";

export function firstPendingStage(input: { config: AutomationConfig; situation: AutomationSituation }): AutomationStage | null {
  const { config, situation } = input;
  if (!executionComplete(situation)) return "execution";
  if (situation.route === "plan" && !reviewComplete(situation.review)) return "review";
  if (config.qa && !qaComplete(situation.qa, priorEnd(situation))) return "qa";
  if (!regressionComplete(situation)) return "regression";
  if (situation.publication?.state !== "opened") return "publication";
  return null;
}

function executionComplete(situation: AutomationSituation) {
  if (situation.route === "direct") return directPassed(situation.execution);
  return situation.execution.tasksComplete && !situation.execution.planRunning;
}

function reviewComplete(review: CycleSituation | null) {
  return review?.state === "accepted" && !review.partial;
}

function qaComplete(qa: CycleSituation | null, priorEnd: Date | null) {
  if (!qa || (qa.state !== "approved" && qa.state !== "accepted")) return false;
  return priorEnd !== null && qa.startedAt > priorEnd;
}

function regressionComplete(situation: AutomationSituation) {
  const regression = situation.regression;
  if (!(regression?.state === "approved" || regression?.state === "accepted") || regression.code !== "current") return false;
  return !situation.baseConflict || !regression.endedAt || situation.baseConflict.at <= regression.endedAt;
}

export function priorEnd(situation: AutomationSituation) {
  return situation.route === "plan" ? situation.review?.endedAt ?? null : situation.execution.endedAt;
}
