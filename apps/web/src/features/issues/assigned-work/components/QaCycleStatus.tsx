import type { QaCycleView } from "../qaContract";
import { qaHeadline } from "../qaHeadline";
import { QaChoiceSummary } from "./QaChoiceSummary";

type Props = { cycle: QaCycleView | null; reader: boolean };

export function QaCycleStatus({ cycle, reader }: Props) {
  return (
    <div className="space-y-2">
      <p aria-live="polite" className="text-base font-semibold text-ink">{qaHeadline(cycle, reader)}</p>
      {cycle ? <QaChoiceSummary qa={cycle.qa} executor={cycle.executor} /> : null}
    </div>
  );
}
