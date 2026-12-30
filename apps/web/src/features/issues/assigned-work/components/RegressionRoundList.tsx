import { formatMoment } from "@/lib/tasks/formatMoment";
import type { RegressionCycleView, RegressionRoundView } from "../regressionContract";
import { REGRESSION_NO_ROUNDS, REGRESSION_ROUNDS_HEADING, REGRESSION_ROUND_IN_PROGRESS, REGRESSION_ROUND_NO_RESULT, REGRESSION_VERDICT_LABEL, regressionRoundLabel } from "../regressionCopy";
import { BaseIntegrationSummary } from "./BaseIntegrationSummary";

type Props = { cycle: RegressionCycleView; selected: number | null; onSelect: (round: number) => void };

const RUNNING_STATES: readonly string[] = ["reviewing", "executing"];

function resultOf(cycle: RegressionCycleView, round: RegressionRoundView) {
  if (round.verdict) return REGRESSION_VERDICT_LABEL[round.verdict];
  return round.number === cycle.round && RUNNING_STATES.includes(cycle.state) ? REGRESSION_ROUND_IN_PROGRESS : REGRESSION_ROUND_NO_RESULT;
}

function RoundSummary({ cycle, round }: { cycle: RegressionCycleView; round: RegressionRoundView }) {
  return (
    <>
      <span className="font-medium text-ink">{regressionRoundLabel(round.number)}</span>
      <span className="text-ink-2">{resultOf(cycle, round)}</span>
      {round.at ? <time dateTime={round.at} className="text-ink-3">{formatMoment(round.at)}</time> : null}
    </>
  );
}

export function RegressionRoundList({ cycle, selected, onSelect }: Props) {
  if (cycle.rounds.length === 0) return <p className="text-sm text-ink-2">{REGRESSION_NO_ROUNDS}</p>;
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium text-ink">{REGRESSION_ROUNDS_HEADING}</h3>
      <ol aria-label={REGRESSION_ROUNDS_HEADING} className="space-y-1.5">
        {[...cycle.rounds].sort((first, second) => second.number - first.number).map((round) => (
          <li key={round.number} className="rounded-md border border-line text-sm">
            {round.reportVersionId && round.verdict ? (
              <button type="button" aria-current={round.number === selected ? "true" : undefined} onClick={() => onSelect(round.number)} className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-left aria-[current=true]:bg-surface"><RoundSummary cycle={cycle} round={round} /></button>
            ) : (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2"><RoundSummary cycle={cycle} round={round} /></div>
            )}
            {round.integration ? <div className="border-t border-line px-3 py-2"><BaseIntegrationSummary integration={round.integration} /></div> : null}
          </li>
        ))}
      </ol>
    </div>
  );
}
