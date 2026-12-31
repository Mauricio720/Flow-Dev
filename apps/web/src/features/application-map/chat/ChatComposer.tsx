import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { COMPOSER_HINT, COMPOSER_LABEL, COMPOSER_PLACEHOLDER, SEND, SENDING } from "./chatCopy";
import { MESSAGE_MAX, useComposerSubmit } from "./useComposerSubmit";

export type ComposerProps = { draft: string; onDraft: (draft: string) => void; context: string; readOnlyReason: string | null; busy: boolean; error: string | null; onSend: () => void };

export function ChatComposer({ draft, onDraft, context, readOnlyReason, busy, error, onSend }: ComposerProps) {
  const blocked = busy || readOnlyReason !== null;
  const { submit, onKeyDown } = useComposerSubmit(!blocked && draft.trim().length > 0, onSend);
  return (
    <form onSubmit={submit} className="space-y-2 border-t border-line p-3">
      <p className="text-xs text-ink-3">{context}</p>
      <Textarea aria-label={COMPOSER_LABEL} placeholder={COMPOSER_PLACEHOLDER} value={draft} disabled={readOnlyReason !== null} maxLength={MESSAGE_MAX} rows={3} onChange={(event) => onDraft(event.target.value)} onKeyDown={onKeyDown} />
      {readOnlyReason ? <p className="text-sm text-state-attention-ink">{readOnlyReason}</p> : null}
      {error ? <p role="alert" className="text-sm text-state-error-ink">{error}</p> : null}
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-ink-3">{COMPOSER_HINT}</p>
        <Button type="submit" size="sm" disabled={blocked || !draft.trim()}>{busy ? SENDING : SEND}</Button>
      </div>
    </form>
  );
}
