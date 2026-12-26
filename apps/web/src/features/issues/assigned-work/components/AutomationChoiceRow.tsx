import type { AutomationFailure } from "../hooks/useAutomationForm";
import type { AgentChoice, AgentOption } from "../terminalContract";
import { AgentChoiceField } from "./AgentChoiceField";

type Props = { label: string; field: string; agents: AgentOption[]; value: AgentChoice; failure: AutomationFailure | null; onChange: (choice: AgentChoice) => void };

export function AutomationFieldError({ failure, field }: Pick<Props, "failure" | "field">) {
  return failure?.field === field ? <p role="alert" className="text-sm text-destructive">{failure.message}</p> : null;
}

export function AutomationChoiceRow({ label, field, agents, value, failure, onChange }: Props) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-xs text-ink-3">{label}</legend>
      <AgentChoiceField compact agents={agents} value={value} onChange={onChange} />
      <AutomationFieldError failure={failure} field={field} />
    </fieldset>
  );
}
