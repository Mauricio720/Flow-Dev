import type { RegressionTab } from "../hooks/useRegressionTab";
import type { RegressionCycleView } from "../regressionContract";
import { REGRESSION_FAILURE_HEADING, REGRESSION_NO_ROUNDS, REGRESSION_STAGE_LABEL } from "../regressionCopy";
import type { TerminalScope } from "../terminalContract";
import { BaseIntegrationSummary } from "./BaseIntegrationSummary";
import { RegressionReport } from "./RegressionReport";
import { RegressionRoundList } from "./RegressionRoundList";

type Props = { scope: TerminalScope; cycle: RegressionCycleView | null; stage: Pick<RegressionTab, "selectedRound" | "select" | "report"> };

function Outcome({ scope, cycle, stage }: Props & { cycle: RegressionCycleView }) {
  const { selectedRound, report } = stage;
  const reportVersionId = cycle.rounds.find(({ number }) => number === selectedRound)?.reportVersionId ?? null;
  if (selectedRound !== null) return <RegressionReport scope={scope} round={selectedRound} reportVersionId={reportVersionId} report={report} />;
  if (cycle.state !== "failed" || !cycle.failure) return null;
  return (
    <div className="space-y-1 rounded-xl border border-line bg-raised px-5 py-4">
      <h3 className="text-sm font-medium text-ink">{REGRESSION_FAILURE_HEADING}</h3>
      <p className="text-sm text-ink-2 [overflow-wrap:anywhere]">{cycle.failure}</p>
    </div>
  );
}

function CurrentIntegration({ cycle }: { cycle: RegressionCycleView }) {
  const { integration, rounds } = cycle;
  if (!integration || rounds.some((round) => round.integration?.id === integration.id)) return null;
  return <div className="rounded-xl border border-line bg-raised px-5 py-4"><BaseIntegrationSummary integration={integration} /></div>;
}

export function RegressionStage({ scope, cycle, stage }: Props) {
  return (
    <section aria-label={REGRESSION_STAGE_LABEL} className="space-y-6">
      {cycle ? (
        <>
          <CurrentIntegration cycle={cycle} />
          <RegressionRoundList cycle={cycle} selected={stage.selectedRound} onSelect={stage.select} />
          <Outcome scope={scope} cycle={cycle} stage={stage} />
        </>
      ) : <p className="text-sm text-ink-2">{REGRESSION_NO_ROUNDS}</p>}
    </section>
  );
}
