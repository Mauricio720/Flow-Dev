import { Button } from "@/components/ui/button";
import type { RegressionAgents } from "../hooks/useRegressionActions";
import { REGRESSION_ACTION_LABEL, REGRESSION_CANCEL_LABEL, REGRESSION_EXECUTOR_FIELD_LABEL, REGRESSION_RETRY_HINT, REGRESSION_RUNNER_FIELD_LABEL } from "../regressionCopy";
import type { AgentOption } from "../terminalContract";
import { AgentChoiceField } from "./AgentChoiceField";

type Props = { agents: AgentOption[]; value: RegressionAgents; disabled: boolean; failure: string | null; onChange: (value: RegressionAgents) => void; onSubmit: () => void; onCancel: () => void };

export function RegressionRetryForm({ agents, value, disabled, failure, onChange, onSubmit, onCancel }: Props) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-2">{REGRESSION_RETRY_HINT}</p>
      <fieldset className="space-y-2"><legend className="text-sm font-medium text-ink">{REGRESSION_RUNNER_FIELD_LABEL}</legend><AgentChoiceField compact agents={agents} value={value.runner} disabled={disabled} onChange={(runner) => onChange({ ...value, runner })} /></fieldset>
      <fieldset className="space-y-2"><legend className="text-sm font-medium text-ink">{REGRESSION_EXECUTOR_FIELD_LABEL}</legend><AgentChoiceField compact agents={agents} value={value.executor} disabled={disabled} onChange={(executor) => onChange({ ...value, executor })} /></fieldset>
      {failure ? <p role="alert" className="text-sm text-destructive">{failure}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={disabled} onClick={onSubmit}>{REGRESSION_ACTION_LABEL.retry}</Button>
        <Button type="button" variant="ghost" disabled={disabled} onClick={onCancel}>{REGRESSION_CANCEL_LABEL}</Button>
      </div>
    </div>
  );
}
