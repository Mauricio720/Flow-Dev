import { agentChoiceLabel } from "../agentChoiceCopy";
import { QA_EXECUTOR_FIELD_LABEL, QA_FIELD_LABEL } from "../qaCopy";
import type { AgentChoice } from "../terminalContract";

type Props = { qa: AgentChoice; executor: AgentChoice };

export function QaChoiceSummary({ qa, executor }: Props) {
  return (
    <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-ink-2">
      <div className="flex gap-1.5"><dt>{QA_FIELD_LABEL}:</dt><dd>{agentChoiceLabel(qa)}</dd></div>
      <div className="flex gap-1.5"><dt>{QA_EXECUTOR_FIELD_LABEL}:</dt><dd>{agentChoiceLabel(executor)}</dd></div>
    </dl>
  );
}
