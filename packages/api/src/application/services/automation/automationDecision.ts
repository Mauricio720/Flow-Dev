import { decideRegression, rerunsExhausted, rerunPause } from "./automationRegressionDecision";
import { decideReview } from "./automationCycleDecision";
import { decideMapGate } from "./automationMapDecision";
import { decidePublication } from "./automationPublicationDecision";
import type { AutomationDecision, DecisionInput } from "./automationDecisionTypes";
import { firstPendingStage, priorEnd } from "./automationProgress";
import type { AutomationSituation } from "./automationSituationTypes";
import { stageAlreadyOpen, stageWorking } from "./automationStageState";
import type { AutomationStage } from "./automationTypes";

export type { AutomationDecision, DecisionInput } from "./automationDecisionTypes";

export function decideAutomation(input: DecisionInput): AutomationDecision {
  if (input.situation.busy || input.situation.needsAnswer) return { kind: "wait" };
  if (input.situation.publication?.state === "opened") return { kind: "complete" };
  const next = firstPendingStage(input);
  if (!next) return { kind: "complete" };
  if (next === "regression" && rerunsExhausted(input)) return rerunPause(input);
  const gate = next === "publication" ? decideMapGate(input.situation) : null;
  if (gate) return gate;
  if (next !== input.stage) return moveTo(next, input.situation);
  if (!stageExists(next, input.situation)) return { kind: "start", stage: next };
  if (stageWorking(next, input.situation)) return { kind: "wait" };
  return decideStage(input, next);
}

function moveTo(stage: AutomationStage, situation: AutomationSituation): AutomationDecision {
  const since = stage === "review" ? null : priorEnd(situation);
  return { kind: stageAlreadyOpen(stage, situation, since) ? "adopt" : "start", stage };
}

function stageExists(stage: AutomationStage, situation: AutomationSituation) {
  if (stage === "review") return situation.review !== null;
  if (stage === "qa") return situation.qa !== null;
  if (stage === "regression") return situation.regression !== null;
  return stage === "execution" ? situation.execution.state !== "idle" : situation.publication !== null;
}

function decideStage(input: DecisionInput, stage: AutomationStage): AutomationDecision {
  if (stage === "review" || stage === "qa") return decideReview(input, stage);
  if (stage === "regression") return decideRegression(input);
  if (stage === "publication") return decidePublication(input);
  return { kind: "wait" };
}
