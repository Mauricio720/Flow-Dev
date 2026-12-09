"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useReviewStartFlow } from "../hooks/useReviewStartFlow";
import type { ReviewStartInput, ReviewStartOutcome } from "../hooks/useReviewActions";
import type { ReviewGetView } from "../reviewContract";
import { NO_CRITERIA_CONFIRM_MESSAGE, NO_CRITERIA_NOTE, REVIEWER_FIELD_LABEL, REVIEW_CANCEL_LABEL, REVIEW_ANYWAY_LABEL, START_ANYWAY_LABEL, START_REVIEW_LABEL, missingTasksText, openSessionsConfirmText, partialConfirmText } from "../reviewCopy";
import { reviewCriteriaMissing } from "../reviewModel";
import { AgentChoiceField } from "./AgentChoiceField";
import { FixChoicesField } from "./FixChoicesField";
import { ReviewConfirm } from "./ReviewConfirm";

type Props = { view: ReviewGetView; onStart: (input: ReviewStartInput) => Promise<ReviewStartOutcome>; onCancel?: () => void };
type Flow = ReturnType<typeof useReviewStartFlow>;

function confirmCopy(pending: Flow["pending"], view: ReviewGetView) {
  if (pending?.kind === "partial") return { message: partialConfirmText(view.tasks.total - view.tasks.completed, view.tasks.total), label: REVIEW_ANYWAY_LABEL };
  if (pending?.kind === "criteria") return { message: NO_CRITERIA_CONFIRM_MESSAGE, label: REVIEW_ANYWAY_LABEL };
  return { message: openSessionsConfirmText(pending?.kind === "sessions" ? pending.count : 0), label: START_ANYWAY_LABEL };
}

function blockerOf(view: ReviewGetView, flow: Flow) {
  const missing = view.tasks.total - view.tasks.completed;
  if (reviewCriteriaMissing(view)) return { note: NO_CRITERIA_NOTE, askAnyway: flow.askWithoutCriteria };
  if (missing > 0) return { note: missingTasksText(missing, view.tasks.total), askAnyway: flow.askPartial };
  return null;
}

export function ReviewStartForm({ view, onStart, onCancel }: Props) {
  const [reviewer, setReviewer] = useState(view.defaults.reviewer);
  const [fixes, setFixes] = useState(view.defaults.fixes);
  const flow = useReviewStartFlow(onStart, { reviewer, fixes });
  const trigger = useRef<HTMLButtonElement>(null);
  const blocker = blockerOf(view, flow);
  const confirm = confirmCopy(flow.pending, view);
  return (
    <div className="space-y-4">
      <fieldset className="space-y-2"><legend className="text-sm font-medium text-ink">{REVIEWER_FIELD_LABEL}</legend><AgentChoiceField compact agents={view.agents} value={reviewer} onChange={setReviewer} /></fieldset>
      <FixChoicesField agents={view.agents} value={fixes} onChange={setFixes} failure={flow.failure} />
      {blocker ? <p className="text-sm text-ink-2">{blocker.note}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button ref={trigger} type="button" disabled={flow.busy || blocker !== null} onClick={() => void flow.start()}>{START_REVIEW_LABEL}</Button>
        {blocker ? <Button type="button" variant="outline" disabled={flow.busy} onClick={blocker.askAnyway}>{REVIEW_ANYWAY_LABEL}</Button> : null}
        {onCancel ? <Button type="button" variant="ghost" disabled={flow.busy} onClick={onCancel}>{REVIEW_CANCEL_LABEL}</Button> : null}
      </div>
      {flow.failure && !flow.failure.type ? <p role="alert" className="text-sm text-destructive">{flow.failure.message}</p> : null}
      {flow.pending ? <ReviewConfirm message={confirm.message} confirmLabel={confirm.label} trigger={trigger} onConfirm={() => void flow.confirm()} onCancel={flow.cancel} /> : null}
    </div>
  );
}
