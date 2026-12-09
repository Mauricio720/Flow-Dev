import { agentChoiceLabel } from "../agentChoiceCopy";
import type { ReviewCycleView } from "../reviewContract";
import { FIXES_FIELD_LABEL, PARTIAL_MARK, REVIEWER_FIELD_LABEL, fixesSummary } from "../reviewCopy";

type Props = { cycle: ReviewCycleView };

export function ReviewCycleStatus({ cycle }: Props) {
  return (
    <div className="space-y-2">
      {cycle.partial ? <span className="inline-block rounded-md border border-line px-2 py-0.5 text-xs text-ink-2">{PARTIAL_MARK}</span> : null}
      <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-ink-2">
        <div className="flex gap-1.5"><dt>{REVIEWER_FIELD_LABEL}:</dt><dd>{agentChoiceLabel(cycle.reviewer)}</dd></div>
        <div className="flex gap-1.5"><dt>{FIXES_FIELD_LABEL}:</dt><dd>{fixesSummary(cycle.fixes)}</dd></div>
      </dl>
    </div>
  );
}
