import { formatMoment } from "@/lib/tasks/formatMoment";
import type { ReviewRoundView } from "../reviewContract";
import { ROUNDS_HEADING, ROUND_IN_PROGRESS, VERDICT_LABEL } from "../reviewCopy";
import { reviewRoundLabel } from "../reviewRoundCopy";
import { hasReport } from "../reviewRoundModel";
import { REVIEW_BAR_COPY } from "../stageBarCopy";

type Props = { rounds: ReviewRoundView[]; selected: number | null; onSelect: (round: number) => void };

function RoundLine({ round }: { round: ReviewRoundView }) {
  return (
    <>
      <span className="font-medium text-ink">{reviewRoundLabel(round.number)}</span>
      <span className="text-ink-2">{round.verdict ? VERDICT_LABEL[round.verdict] : ROUND_IN_PROGRESS}</span>
      {round.at ? <time dateTime={round.at} className="text-ink-3">{formatMoment(round.at)}</time> : null}
    </>
  );
}

export function ReviewRoundList({ rounds, selected, onSelect }: Props) {
  if (rounds.length === 0) return <p className="text-sm text-ink-2">{REVIEW_BAR_COPY.noRounds}</p>;
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium text-ink">{ROUNDS_HEADING}</h3>
      <ol aria-label={ROUNDS_HEADING} className="space-y-1.5">
        {[...rounds].sort((first, second) => second.number - first.number).map((round) => (
          <li key={round.number} className="rounded-md border border-line text-sm">
            {hasReport(round) ? (
              <button type="button" aria-current={round.number === selected ? "true" : undefined} onClick={() => onSelect(round.number)} className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-left aria-[current=true]:bg-surface"><RoundLine round={round} /></button>
            ) : (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2"><RoundLine round={round} /></div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
