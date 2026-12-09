import type { TaskDetail } from "../contract";
import type { ReviewGetView } from "../reviewContract";
import { REVIEW_STAGE_LABEL } from "../reviewCopy";
import { reviewBasisLine } from "../reviewModel";
import { ReviewBatchList } from "./ReviewBatchList";
import { ReviewCycleStatus } from "./ReviewCycleStatus";

type Props = { detail: TaskDetail; view: ReviewGetView };

export function ReviewProgress({ detail, view }: Props) {
  const { cycle } = view;
  const issueNumber = detail.planning.source?.issueNumber ?? detail.publication?.issueNumber ?? null;
  const basisLine = reviewBasisLine(view, issueNumber);
  const batches = cycle?.rounds.find((round) => round.number === cycle.round)?.batches ?? [];
  return (
    <section aria-label={REVIEW_STAGE_LABEL} className="space-y-6">
      {cycle ? <ReviewCycleStatus cycle={cycle} /> : null}
      {basisLine ? <p className="text-sm text-ink-2 [overflow-wrap:anywhere]">{basisLine}</p> : null}
      {cycle ? <ReviewBatchList round={cycle.round} batches={batches} /> : null}
    </section>
  );
}
