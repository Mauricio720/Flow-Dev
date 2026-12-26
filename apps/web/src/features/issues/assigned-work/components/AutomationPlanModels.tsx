import { Button } from "@/components/ui/button";
import { agentChoiceLabel } from "../agentChoiceCopy";
import { PLAN_MODELS_LABEL, PLAN_SHORTCUT_LABEL, SAME_AS_EXECUTION_LABEL, SESSION_REVIEWER_LABEL, planSessionText } from "../automationFormCopy";
import type { ExecutionReviewData } from "../executionReviewContract";
import type { AgentChoice } from "../terminalContract";

export type AutomationPlanModelsProps = { choices: AgentChoice[]; onShowPlan: () => void };

export function AutomationPlanModels({ choices, onShowPlan }: AutomationPlanModelsProps) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-ink">{PLAN_MODELS_LABEL}</p>
      <ul aria-label={PLAN_MODELS_LABEL} className="space-y-1 text-sm text-ink-2">
        {choices.map((choice, index) => <li key={index}>{planSessionText(index + 1, agentChoiceLabel(choice))}</li>)}
      </ul>
      <Button type="button" size="sm" variant="ghost" onClick={onShowPlan}>{PLAN_SHORTCUT_LABEL}</Button>
    </div>
  );
}

export function AutomationSessionReviewer({ reviewer }: { reviewer: ExecutionReviewData["reviewer"] }) {
  return (
    <p className="text-sm text-ink-2">
      <span className="block text-xs text-ink-3">{SESSION_REVIEWER_LABEL}</span>
      <span>{reviewer.mode === "other" ? agentChoiceLabel(reviewer as AgentChoice) : SAME_AS_EXECUTION_LABEL}</span>
    </p>
  );
}
