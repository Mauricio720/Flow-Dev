"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ACCEPT_PENDENCIES_LABEL, GUIDANCE_FIELD_LABEL, GUIDANCE_LIMIT, GUIDANCE_LIMIT_MESSAGE, GUIDE_FIX_LABEL, SEND_GUIDANCE_LABEL } from "../executionReviewCopy";
import { lengthCounter } from "../sessionCopy";

type Props = { pending: boolean; error: string | null; onAccept: () => void; onGuide: (guidance: string) => void };

function GuidanceForm({ pending, onGuide }: Pick<Props, "pending" | "onGuide">) {
  const [text, setText] = useState("");
  const fieldId = useId();
  const tooLong = text.length > GUIDANCE_LIMIT;
  const blocked = pending || tooLong || text.trim().length === 0;
  return (
    <div className="space-y-2">
      <label htmlFor={fieldId} className="text-sm text-ink-2">{GUIDANCE_FIELD_LABEL}</label>
      <Textarea id={fieldId} value={text} disabled={pending} aria-invalid={tooLong ? true : undefined} onChange={(event) => setText(event.target.value)} className="min-h-20" />
      <p className={`text-xs ${tooLong ? "text-destructive" : "text-ink-3"}`}>{tooLong ? GUIDANCE_LIMIT_MESSAGE : lengthCounter(text.length, GUIDANCE_LIMIT)}</p>
      <Button type="button" variant="outline" disabled={blocked} aria-busy={pending} onClick={() => onGuide(text)}>{SEND_GUIDANCE_LABEL}</Button>
    </div>
  );
}

export function ExecutionReviewDecision({ pending, error, onAccept, onGuide }: Props) {
  const [guiding, setGuiding] = useState(false);
  return (
    <div className="space-y-3">
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={pending} aria-busy={pending} onClick={onAccept}>{ACCEPT_PENDENCIES_LABEL}</Button>
        <Button type="button" variant="outline" disabled={pending} aria-expanded={guiding} onClick={() => setGuiding(true)}>{GUIDE_FIX_LABEL}</Button>
      </div>
      {guiding && <GuidanceForm pending={pending} onGuide={onGuide} />}
    </div>
  );
}
