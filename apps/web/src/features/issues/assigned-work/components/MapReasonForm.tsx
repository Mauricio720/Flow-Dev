import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { MAP_CANCEL } from "../mapReconciliationCopy";

type Props = { label: string; submit: string; invalid: string; limit: number; busy: boolean; onSubmit: (text: string) => void; onCancel: () => void };

export function MapReasonForm({ label, submit, invalid, limit, busy, onSubmit, onCancel }: Props) {
  const id = useId();
  const [text, setText] = useState("");
  const [failed, setFailed] = useState(false);
  function send(event: FormEvent) {
    event.preventDefault();
    const length = Array.from(text.trim()).length;
    if (length < 1 || length > limit) return setFailed(true);
    setFailed(false);
    onSubmit(text.trim());
  }
  return (
    <form onSubmit={send} className="space-y-1.5">
      <label htmlFor={id} className="block text-xs text-ink-3">{label}</label>
      <textarea id={id} autoFocus rows={2} value={text} aria-invalid={failed} aria-describedby={failed ? `${id}-error` : undefined} onChange={(event) => setText(event.target.value)} className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink" />
      {failed && <p id={`${id}-error`} role="alert" className="text-sm text-destructive">{invalid}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" variant="outline" disabled={busy}>{submit}</Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>{MAP_CANCEL}</Button>
      </div>
    </form>
  );
}
