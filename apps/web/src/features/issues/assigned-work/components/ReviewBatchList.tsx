import { agentChoiceLabel } from "../agentChoiceCopy";
import type { ReviewBatchView } from "../reviewContract";
import { BATCH_STATE_LABEL, batchName, batchesHeading } from "../reviewCopy";

type Props = { round: number; batches: ReviewBatchView[] };

export function ReviewBatchList({ round, batches }: Props) {
  if (batches.length === 0) return null;
  return (
    <ol aria-label={batchesHeading(round)} className="basis-full space-y-1 border-l border-line pl-3">
      {batches.map((batch) => (
        <li key={batch.position} className="space-y-0.5 text-sm">
          <p className="flex flex-wrap gap-x-2 text-ink">
            <span className="font-medium">{batchName(batch)}</span>
            {batch.complexity ? <span className="text-ink-3">{batch.complexity}</span> : null}
            <span className="text-ink-2">{BATCH_STATE_LABEL[batch.state]}</span>
          </p>
          {batch.findings ? <p className="text-ink-2">{batch.findings}</p> : null}
          <p className="text-xs text-ink-3">{agentChoiceLabel(batch.choice)}</p>
        </li>
      ))}
    </ol>
  );
}
