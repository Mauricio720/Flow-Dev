import type { RefObject } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { ComposerProps } from "../chat/ChatComposer";
import { SENDING } from "../chat/chatCopy";
import { MESSAGE_MAX, useComposerSubmit } from "../chat/useComposerSubmit";
import { ADJUST_FIELD, ADJUST_HINT, ADJUST_PLACEHOLDER, ADJUST_SEND, CREATE_ISSUE } from "./adjustCopy";

type Props = ComposerProps & { fieldRef: RefObject<HTMLTextAreaElement | null>; onCreateIssue: (() => void) | null };

export function AdjustForm({ draft, onDraft, context, readOnlyReason, busy, error, onSend, fieldRef, onCreateIssue }: Props) {
  const writable = readOnlyReason === null && draft.trim().length > 0;
  const { submit, onKeyDown } = useComposerSubmit(writable && !busy, onSend);
  return (
    <form onSubmit={submit} className="space-y-2">
      <p className="text-xs text-ink-3">{context}</p>
      <Textarea ref={fieldRef} aria-label={ADJUST_FIELD} placeholder={ADJUST_PLACEHOLDER} value={draft} readOnly={readOnlyReason !== null} maxLength={MESSAGE_MAX} rows={3} onChange={(event) => onDraft(event.target.value)} onKeyDown={onKeyDown} />
      {readOnlyReason ? <p className="text-sm text-state-attention-ink">{readOnlyReason}</p> : null}
      {error ? <p role="alert" className="text-sm text-state-error-ink">{error}</p> : null}
      <div className="flex flex-wrap justify-end gap-2">
        {onCreateIssue ? <Button type="button" size="sm" variant="outline" disabled={!writable} onClick={onCreateIssue}>{CREATE_ISSUE}</Button> : null}
        <Button type="submit" size="sm" disabled={busy || !writable}>{busy ? SENDING : ADJUST_SEND}</Button>
      </div>
      <p className="text-xs text-ink-3">{ADJUST_HINT}</p>
    </form>
  );
}
