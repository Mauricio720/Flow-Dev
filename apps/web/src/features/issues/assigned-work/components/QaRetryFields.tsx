import type { QaRetryAgents } from "../hooks/useQaActions";
import { QA_EXECUTOR_FIELD_LABEL, QA_FIELD_LABEL, QA_RETRY_AGENTS_HINT } from "../qaCopy";
import type { AgentOption } from "../terminalContract";
import { AgentChoiceField } from "./AgentChoiceField";

type Props = { agents: AgentOption[]; value: QaRetryAgents; disabled: boolean; onChange: (value: QaRetryAgents) => void };

export function QaRetryFields({ agents, value, disabled, onChange }: Props) {
  return (
    <div className="space-y-4 pb-2">
      <p className="text-sm text-ink-2">{QA_RETRY_AGENTS_HINT}</p>
      <fieldset className="space-y-2"><legend className="text-sm font-medium text-ink">{QA_FIELD_LABEL}</legend><AgentChoiceField compact agents={agents} value={value.qa} disabled={disabled} onChange={(qa) => onChange({ ...value, qa })} /></fieldset>
      <fieldset className="space-y-2"><legend className="text-sm font-medium text-ink">{QA_EXECUTOR_FIELD_LABEL}</legend><AgentChoiceField compact agents={agents} value={value.executor} disabled={disabled} onChange={(executor) => onChange({ ...value, executor })} /></fieldset>
    </div>
  );
}
