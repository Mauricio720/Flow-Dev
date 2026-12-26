import { useId } from "react";
import { ACCEPT_CAVEATS_HINT, ACCEPT_CAVEATS_LABEL, LIMIT_FIELD_LABEL } from "../automationFormCopy";
import type { AutomationFormState } from "../hooks/useAutomationForm";

export function AutomationRuleFields({ form }: { form: AutomationFormState }) {
  const limitId = useId();
  const hintId = useId();
  return (
    <div className="space-y-3 border-t border-line pt-3">
      <div className="flex flex-col gap-1 text-sm">
        <label htmlFor={limitId} className="text-xs text-ink-3">{LIMIT_FIELD_LABEL}</label>
        <input id={limitId} type="number" min={1} max={10} value={form.limit} aria-invalid={form.limitError !== null} onChange={(event) => form.setLimit(event.target.value)} className="h-9 w-24 rounded-md border border-line bg-surface px-2 text-sm text-ink" />
        {form.limitError ? <p role="alert" className="text-sm text-destructive">{form.limitError}</p> : null}
      </div>
      <label className="flex items-center gap-2 text-sm text-ink"><input type="checkbox" checked={form.config.acceptCaveats} aria-describedby={hintId} onChange={(event) => form.patch({ acceptCaveats: event.target.checked })} className="size-4 accent-primary" />{ACCEPT_CAVEATS_LABEL}</label>
      <p id={hintId} className="text-xs text-ink-3">{ACCEPT_CAVEATS_HINT}</p>
    </div>
  );
}
