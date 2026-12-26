"use client";

import { useState } from "react";
import { QA_EXECUTOR_LABEL, QA_TESTER_LABEL, QA_TOGGLE_LABEL, REGRESSION_EXECUTOR_LABEL, REGRESSION_RUNNER_LABEL, REVIEWER_LABEL } from "../automationFormCopy";
import type { AutomationFormState } from "../hooks/useAutomationForm";
import type { AgentOption } from "../terminalContract";
import { AutomationChoiceRow } from "./AutomationChoiceRow";
import { FixChoicesField } from "./FixChoicesField";

type Props = { form: AutomationFormState; agents: AgentOption[] };

export function AutomationReviewFields({ form, agents }: Props) {
  const review = form.config.review;
  if (!review) return null;
  return (
    <>
      <AutomationChoiceRow label={REVIEWER_LABEL} field="review.reviewer" agents={agents} value={review.reviewer} failure={form.failure} onChange={(reviewer) => form.patch({ review: { ...review, reviewer } })} />
      <FixChoicesField agents={agents} value={review.fixes} failure={form.fixFailure} onChange={(fixes) => form.patch({ review: { ...review, fixes } })} />
    </>
  );
}

export function AutomationQaFields({ form, agents }: Props) {
  const { qa, regression } = form.config;
  const [remembered, setRemembered] = useState(qa ?? { qa: regression.runner, executor: regression.executor });
  const toggle = (checked: boolean) => {
    if (qa) setRemembered(qa);
    form.patch({ qa: checked ? remembered : null });
  };
  return (
    <>
      <label className="flex items-center gap-2 text-sm text-ink"><input type="checkbox" checked={qa !== null} onChange={(event) => toggle(event.target.checked)} className="size-4 accent-primary" />{QA_TOGGLE_LABEL}</label>
      {qa ? <AutomationChoiceRow label={QA_TESTER_LABEL} field="qa.qa" agents={agents} value={qa.qa} failure={form.failure} onChange={(choice) => form.patch({ qa: { ...qa, qa: choice } })} /> : null}
      {qa ? <AutomationChoiceRow label={QA_EXECUTOR_LABEL} field="qa.executor" agents={agents} value={qa.executor} failure={form.failure} onChange={(executor) => form.patch({ qa: { ...qa, executor } })} /> : null}
    </>
  );
}

export function AutomationRegressionFields({ form, agents }: Props) {
  const { regression } = form.config;
  return (
    <>
      <AutomationChoiceRow label={REGRESSION_RUNNER_LABEL} field="regression.runner" agents={agents} value={regression.runner} failure={form.failure} onChange={(runner) => form.patch({ regression: { ...regression, runner } })} />
      <AutomationChoiceRow label={REGRESSION_EXECUTOR_LABEL} field="regression.executor" agents={agents} value={regression.executor} failure={form.failure} onChange={(executor) => form.patch({ regression: { ...regression, executor } })} />
    </>
  );
}
