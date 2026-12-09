import { formatMoment } from "@/lib/tasks/formatMoment";
import type { QaRoundView } from "../qaContract";
import { QA_ROUNDS_HEADING, QA_ROUND_IN_PROGRESS, qaRoundLabel } from "../qaCopy";
import { VERDICT_LABEL } from "../reviewCopy";
import { QA_BAR_COPY } from "../stageBarCopy";

type Props = { rounds: QaRoundView[]; selected: number | null; onSelect: (round: number) => void };

function RoundSummary({ round }: { round: QaRoundView }) {
  return (
    <>
      <span className="font-medium text-ink">{qaRoundLabel(round.number)}</span>
      <span className="text-ink-2">{round.verdict ? VERDICT_LABEL[round.verdict] : QA_ROUND_IN_PROGRESS}</span>
      {round.at ? <time dateTime={round.at} className="text-ink-3">{formatMoment(round.at)}</time> : null}
    </>
  );
}

export function QaRoundList({ rounds, selected, onSelect }: Props) {
  if (rounds.length === 0) return <p className="text-sm text-ink-2">{QA_BAR_COPY.noRounds}</p>;
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium text-ink">{QA_ROUNDS_HEADING}</h3>
      <ol aria-label={QA_ROUNDS_HEADING} className="space-y-1.5">
        {[...rounds].sort((first, second) => second.number - first.number).map((round) => (
          <li key={round.number} className="rounded-md border border-line text-sm">
            {round.reportPath && round.verdict ? (
              <button type="button" aria-current={round.number === selected ? "true" : undefined} onClick={() => onSelect(round.number)} className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-left aria-[current=true]:bg-surface"><RoundSummary round={round} /></button>
            ) : (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2"><RoundSummary round={round} /></div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
