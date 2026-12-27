import type { ReactNode } from "react";
import type { QaTab } from "../hooks/useQaTab";
import type { QaGetView } from "../qaContract";
import { QA_PLAN_LOADING, QA_STAGE_LABEL } from "../qaCopy";
import { planReady } from "../qaModel";
import type { TerminalScope } from "../terminalContract";
import type { StageSubTabsConfig } from "../stageBarContract";
import { QA_BAR_COPY, SUB_TAB_LABELS } from "../stageBarCopy";
import { BUGS_SUB_TAB_ID, QA_PLAN_SUB_TAB_ID, ROUNDS_SUB_TAB_ID, qaSubTab } from "../subTabModel";
import { QaBugList } from "./QaBugList";
import { QaChoiceSummary } from "./QaChoiceSummary";
import { QaPlan } from "./QaPlan";
import { QaReport } from "./QaReport";
import { QaRoundList } from "./QaRoundList";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

type Input = { view: QaGetView; stage: QaTab };
type ScopedInput = Input & { scope: TerminalScope };

const Panel = ({ view, children }: { view: QaGetView; children: ReactNode }) => (
  <section aria-label={QA_STAGE_LABEL} className="space-y-8">
    {view.cycle ? <QaChoiceSummary qa={view.cycle.qa} executor={view.cycle.executor} /> : null}
    {children}
  </section>
);

function PlanPanel({ view, stage }: Input) {
  const { cycle } = view;
  if (!cycle) return <p className="text-sm text-ink-2">{QA_BAR_COPY.noPlan}</p>;
  if (!planReady(cycle)) return <LoadingSkeleton label={QA_PLAN_LOADING} shape="document" />;
  return <QaPlan plan={stage.plan} ready />;
}

function RoundsPanel({ scope, view, stage }: ScopedInput) {
  const rounds = view.cycle?.rounds ?? [];
  const round = rounds.find((candidate) => candidate.number === stage.selectedRound);
  return (
    <>
      <QaRoundList rounds={rounds} selected={stage.selectedRound} onSelect={stage.select} />
      <QaReport scope={scope} round={round} report={stage.report} />
    </>
  );
}

function bugsTab({ view, stage }: Input) {
  return { id: BUGS_SUB_TAB_ID, label: SUB_TAB_LABELS.bugs, panel: <Panel view={view}><QaBugList bugs={stage.bugs} /></Panel> };
}

export function qaSubTabs({ scope, view, stage }: ScopedInput): StageSubTabsConfig {
  return {
    label: QA_BAR_COPY.subTabsLabel,
    flowId: qaSubTab(view.cycle),
    items: [
      { id: QA_PLAN_SUB_TAB_ID, label: SUB_TAB_LABELS.qaPlan, panel: <Panel view={view}><PlanPanel view={view} stage={stage} /></Panel> },
      { id: ROUNDS_SUB_TAB_ID, label: SUB_TAB_LABELS.rounds, panel: <Panel view={view}><RoundsPanel scope={scope} view={view} stage={stage} /></Panel> },
      ...(view.cycle ? [bugsTab({ view, stage })] : []),
    ],
  };
}
