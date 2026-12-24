import type { RegressionTab } from "../hooks/useRegressionTab";
import type { RegressionCycleView } from "../regressionContract";
import { REGRESSION_FAILURE_HEADING, REGRESSION_NO_ROUNDS, REGRESSION_STAGE_LABEL } from "../regressionCopy";
import { RegressionReport } from "./RegressionReport";
import { RegressionRoundList } from "./RegressionRoundList";

type Props = { cycle: RegressionCycleView | null; stage: Pick<RegressionTab, "selectedRound" | "select" | "report"> };

function Outcome({ cycle, stage }: { cycle: RegressionCycleView; stage: Props["stage"] }) {
  if (stage.selectedRound !== null) return <RegressionReport round={stage.selectedRound} report={stage.report} />;
  if (cycle.state !== "failed" || !cycle.failure) return null;
  return (
    <div className="space-y-1 rounded-xl border border-line bg-raised px-5 py-4">
      <h3 className="text-sm font-medium text-ink">{REGRESSION_FAILURE_HEADING}</h3>
      <p className="text-sm text-ink-2 [overflow-wrap:anywhere]">{cycle.failure}</p>
    </div>
  );
}

export function RegressionStage({ cycle, stage }: Props) {
  return (
    <section aria-label={REGRESSION_STAGE_LABEL} className="space-y-6">
      {cycle ? (
        <>
          <RegressionRoundList cycle={cycle} selected={stage.selectedRound} onSelect={stage.select} />
          <Outcome cycle={cycle} stage={stage} />
        </>
      ) : <p className="text-sm text-ink-2">{REGRESSION_NO_ROUNDS}</p>}
    </section>
  );
}
