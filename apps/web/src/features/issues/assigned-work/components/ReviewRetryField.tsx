import { REVIEWER_FIELD_LABEL, REVIEW_RETRY_AGENT_HINT, retryFixFieldLabel } from "../reviewCopy";
import type { ReviewCycleView } from "../reviewContract";
import { reviewRetryBatch } from "../reviewModel";
import type { AgentChoice, AgentOption } from "../terminalContract";
import { AgentChoiceField } from "./AgentChoiceField";

type Props = { cycle: ReviewCycleView; agents: AgentOption[]; value: AgentChoice; disabled: boolean; onChange: (value: AgentChoice) => void };

const REVIEW_ROLE = "review";

export function ReviewRetryField({ cycle, agents, value, disabled, onChange }: Props) {
  const legend = cycle.step.role === REVIEW_ROLE ? REVIEWER_FIELD_LABEL : retryFixFieldLabel(reviewRetryBatch(cycle));
  return (
    <div className="space-y-4 pb-2">
      <p className="text-sm text-ink-2">{REVIEW_RETRY_AGENT_HINT}</p>
      <fieldset className="space-y-2"><legend className="text-sm font-medium text-ink">{legend}</legend><AgentChoiceField compact agents={agents} value={value} disabled={disabled} onChange={onChange} /></fieldset>
    </div>
  );
}
