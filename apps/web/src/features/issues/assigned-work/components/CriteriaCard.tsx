"use client";

import { useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { renderArtifactMarkdown } from "../artifactMarkdown";
import { ADJUSTMENT_FIELD_LABEL, ADJUSTMENT_LIMIT_MESSAGE, ADJUSTMENT_REQUIRED_MESSAGE, APPROVE_CRITERIA_LABEL, CRITERIA_ADJUSTMENT_LIMIT, CRITERIA_CARD_TITLE, REQUEST_ADJUSTMENT_LABEL, SEND_ADJUSTMENT_LABEL, criteriaSourceLabel, criteriaStateNote } from "../criteriaCopy";
import { MARKDOWN_FRAME } from "../markdownFrame";
import type { CriteriaView } from "../sessionContract";
import { lengthCounter } from "../sessionCopy";

type Props = { criteria: CriteriaView; canDecide: boolean; pending: boolean; error: string | null; onApprove: () => void; onAdjust: (adjustment: string) => void; extraAction?: ReactNode };

const FRAME = "space-y-3 rounded-xl border-2 border-clarify/40 bg-raised p-4";

function adjustmentProblem(text: string, blankAttempted: boolean) {
  if (text.length > CRITERIA_ADJUSTMENT_LIMIT) return ADJUSTMENT_LIMIT_MESSAGE;
  if (blankAttempted && text.trim().length === 0) return ADJUSTMENT_REQUIRED_MESSAGE;
  return null;
}

function AdjustmentForm({ pending, onAdjust }: Pick<Props, "pending" | "onAdjust">) {
  const [text, setText] = useState("");
  const [blankAttempted, setBlankAttempted] = useState(false);
  const fieldId = useId();
  const problem = adjustmentProblem(text, blankAttempted);
  function submit() {
    if (text.trim().length === 0) return setBlankAttempted(true);
    if (text.length <= CRITERIA_ADJUSTMENT_LIMIT) onAdjust(text);
  }
  return (
    <div className="space-y-2">
      <label htmlFor={fieldId} className="text-sm text-ink-2">{ADJUSTMENT_FIELD_LABEL}</label>
      <Textarea id={fieldId} value={text} disabled={pending} aria-invalid={problem ? true : undefined} onChange={(event) => setText(event.target.value)} className="min-h-20" />
      <p className={`text-xs ${problem ? "text-destructive" : "text-ink-3"}`}>{problem ?? lengthCounter(text.length, CRITERIA_ADJUSTMENT_LIMIT)}</p>
      <Button type="button" variant="outline" disabled={pending || text.length > CRITERIA_ADJUSTMENT_LIMIT} aria-busy={pending} onClick={submit}>{SEND_ADJUSTMENT_LABEL}</Button>
    </div>
  );
}

function CriteriaActions({ pending, onApprove, onAdjust, extraAction }: Pick<Props, "pending" | "onApprove" | "onAdjust" | "extraAction">) {
  const [adjusting, setAdjusting] = useState(false);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="publish" disabled={pending} aria-busy={pending} onClick={onApprove}>{APPROVE_CRITERIA_LABEL}</Button>
        {extraAction}
        <Button type="button" variant="outline" disabled={pending} aria-busy={pending} aria-expanded={adjusting} onClick={() => setAdjusting(true)}>{REQUEST_ADJUSTMENT_LABEL}</Button>
      </div>
      {adjusting && <AdjustmentForm pending={pending} onAdjust={onAdjust} />}
    </div>
  );
}

export function CriteriaCard({ criteria, canDecide, pending, error, onApprove, onAdjust, extraAction }: Props) {
  const decidable = criteria.state === "pending" && canDecide;
  return (
    <section aria-label={CRITERIA_CARD_TITLE} className={FRAME}>
      <h3 className="text-[15px] font-semibold text-ink">{CRITERIA_CARD_TITLE}</h3>
      <p className="font-mono text-xs text-ink-3 [overflow-wrap:anywhere]">{criteriaSourceLabel(criteria)}</p>
      <div className={MARKDOWN_FRAME} dangerouslySetInnerHTML={{ __html: renderArtifactMarkdown(criteria.markdown) }} />
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {decidable && <CriteriaActions pending={pending} onApprove={onApprove} onAdjust={onAdjust} extraAction={extraAction} />}
      <p role="status" className="text-xs text-ink-3 [overflow-wrap:anywhere]">{decidable ? "" : criteriaStateNote(criteria)}</p>
    </section>
  );
}
