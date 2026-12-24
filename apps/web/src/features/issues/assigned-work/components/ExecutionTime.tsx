"use client";

import { EXECUTION_TIME_FAILED, EXECUTION_TIME_HEADING, EXECUTION_TIME_LOADING, EXECUTION_TIME_NOTE, PARTIAL_TIME_SUFFIX, TIME_NOT_RECORDED, TIME_STAGE_LABEL, durationText } from "../executionTimeCopy";
import { useExecutionTime } from "../hooks/useExecutionTime";
import type { ExecutionTimeView } from "../publicationContract";
import type { TerminalScope } from "../terminalContract";

const HEADING_ID = "execution-time-heading";

function TimeByStage({ time }: { time: ExecutionTimeView }) {
  if (time.stages.length === 0) return <p className="text-sm text-ink-2">{TIME_NOT_RECORDED}</p>;
  return (
    <>
      <p className="text-sm text-ink-2"><strong className="font-mono text-2xl font-semibold text-ink tabular-nums">{durationText(time.totalMs)}</strong>{time.partial && ` ${PARTIAL_TIME_SUFFIX}`}</p>
      <p className="text-xs text-ink-3">{EXECUTION_TIME_NOTE}</p>
      <dl className="divide-y divide-line text-sm">
        {time.stages.map(({ stage, ms }) => (
          <div key={stage} className="flex items-baseline justify-between gap-4 py-2">
            <dt className="text-ink-2">{TIME_STAGE_LABEL[stage]}</dt>
            <dd className="font-mono tabular-nums">{durationText(ms)}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

export function ExecutionTime({ scope, refreshKey }: { scope: TerminalScope; refreshKey: string | null }) {
  const { time, failed } = useExecutionTime(scope, refreshKey);
  return (
    <section aria-labelledby={HEADING_ID} className="space-y-2 rounded-xl border border-line bg-raised p-5">
      <h2 id={HEADING_ID} className="text-[15px] font-semibold">{EXECUTION_TIME_HEADING}</h2>
      {time && <TimeByStage time={time} />}
      {failed && <p className="text-sm text-clarify-ink">{EXECUTION_TIME_FAILED}</p>}
      {!time && !failed && <p className="text-sm text-ink-2">{EXECUTION_TIME_LOADING}</p>}
    </section>
  );
}
