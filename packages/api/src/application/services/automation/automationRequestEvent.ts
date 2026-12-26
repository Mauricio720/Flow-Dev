import type { AutomationDecision } from "./automationDecision";
import type { AutomationSituation } from "./automationSituationTypes";
import type { AutomationStage } from "./automationTypes";

type RequestDecision = Extract<AutomationDecision, { kind: "request" }>;

const CAVEATS_ACCEPTED: Partial<Record<AutomationStage, string>> = { review: "Ressalvas da Revisão aceitas pela automação", qa: "Ressalvas do QA aceitas pela automação" };

export function automationRequestEvent(decision: RequestDecision, situation: AutomationSituation) {
  if (decision.action === "retry") return undefined;
  const kind = decision.action === "accept" ? "accepted" as const : "fix_requested" as const;
  const cycle = cycleOf(decision.stage, situation);
  const detail = kind === "accepted" && cycle?.state === "caveats" ? CAVEATS_ACCEPTED[decision.stage] ?? null : null;
  return { kind, stage: decision.stage, round: cycle?.round ?? null, detail, actorId: null };
}

function cycleOf(stage: AutomationStage, situation: AutomationSituation) {
  if (stage === "review") return situation.review;
  if (stage === "qa") return situation.qa;
  return stage === "regression" ? situation.regression : null;
}
