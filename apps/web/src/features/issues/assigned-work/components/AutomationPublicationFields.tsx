import { useId } from "react";
import { BASE_FIELD_LABEL, PUBLICATION_AGENT_LABEL } from "../automationFormCopy";
import type { AutomationFormState } from "../hooks/useAutomationForm";
import type { AgentOption } from "../terminalContract";
import { AutomationChoiceRow, AutomationFieldError } from "./AutomationChoiceRow";

export function AutomationPublicationFields({ form, agents }: { form: AutomationFormState; agents: AgentOption[] }) {
  const id = useId();
  const { publication } = form.config;
  return (
    <>
      <AutomationChoiceRow label={PUBLICATION_AGENT_LABEL} field="publication.choice" agents={agents} value={publication.choice} failure={form.failure} onChange={(choice) => form.patch({ publication: { ...publication, choice } })} />
      <div className="flex flex-col gap-1 text-sm">
        <label htmlFor={id} className="text-xs text-ink-3">{BASE_FIELD_LABEL}</label>
        <input id={id} value={publication.baseBranch} onChange={(event) => form.patch({ publication: { ...publication, baseBranch: event.target.value } })} className="h-9 rounded-md border border-line bg-surface px-2 font-mono text-sm text-ink" />
        <AutomationFieldError failure={form.failure} field="publication.baseBranch" />
      </div>
    </>
  );
}
