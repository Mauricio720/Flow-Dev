"use client";

import { Button } from "@/components/ui/button";
import type { AutomationConfig, AutomationOutcome, AutomationRoute, AutomationStage } from "../automationContract";
import { AUTOMATION_FORM_CANCEL_LABEL } from "../automationCopy";
import { useAutomationForm } from "../hooks/useAutomationForm";
import type { ExecutionReviewData } from "../executionReviewContract";
import type { AgentOption } from "../terminalContract";
import { AutomationPlanModels, AutomationSessionReviewer, type AutomationPlanModelsProps } from "./AutomationPlanModels";
import { AutomationPublicationFields } from "./AutomationPublicationFields";
import { AutomationRuleFields } from "./AutomationRuleFields";
import { AutomationQaFields, AutomationRegressionFields, AutomationReviewFields } from "./AutomationStageFields";
import { AutomationStageSection } from "./AutomationStageSection";
import { AutomationTopError } from "./AutomationTopError";

export type AutomationFormProps = { route: AutomationRoute; defaults: AutomationConfig; lockedStages: AutomationStage[]; agents: AgentOption[]; reviewer?: ExecutionReviewData["reviewer"] | null; planModels?: AutomationPlanModelsProps | null; blockedReason?: string | null; submitLabel: string; onSubmit: (config: AutomationConfig) => Promise<AutomationOutcome> };
type Props = AutomationFormProps & { onClose: () => void };

export function AutomationForm({ route, defaults, lockedStages, agents, reviewer, planModels, blockedReason, submitLabel, onSubmit, onClose }: Props) {
  const form = useAutomationForm({ route, defaults, onSubmit, onDone: onClose });
  const locked = (stage: AutomationStage) => lockedStages.includes(stage);
  const fields = { form, agents };
  return (
    <form noValidate onSubmit={form.submit} className="space-y-4">
      <AutomationTopError failure={form.failure} />
      {planModels ? <AutomationPlanModels {...planModels} /> : null}
      {reviewer ? <AutomationSessionReviewer reviewer={reviewer} /> : null}
      {route === "plan" ? <AutomationStageSection stage="review" locked={locked("review")}><AutomationReviewFields {...fields} /></AutomationStageSection> : null}
      <AutomationStageSection stage="qa" locked={locked("qa")}><AutomationQaFields {...fields} /></AutomationStageSection>
      <AutomationStageSection stage="regression" locked={locked("regression")}><AutomationRegressionFields {...fields} /></AutomationStageSection>
      <AutomationStageSection stage="publication" locked={locked("publication")}><AutomationPublicationFields {...fields} /></AutomationStageSection>
      <AutomationRuleFields form={form} />
      {blockedReason ? <p role="status" className="text-sm text-destructive">{blockedReason}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={form.sending || Boolean(blockedReason)}>{submitLabel}</Button>
        <Button type="button" variant="ghost" disabled={form.sending} onClick={onClose}>{AUTOMATION_FORM_CANCEL_LABEL}</Button>
      </div>
    </form>
  );
}
