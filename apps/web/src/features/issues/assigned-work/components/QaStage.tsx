"use client";

import type { TaskDetail } from "../contract";
import type { QaTab } from "../hooks/useQaTab";
import { QA_LOADING, QA_STAGE_LABEL } from "../qaCopy";
import { planReady } from "../qaModel";
import type { AgentOption } from "../terminalContract";
import { QaControls } from "./QaControls";
import { QaPlan } from "./QaPlan";
import { QaReport } from "./QaReport";
import { QaRoundList } from "./QaRoundList";

type Props = { detail: TaskDetail; agents: AgentOption[]; reader: boolean; refresh: () => Promise<void>; stage: QaTab };

export function QaStage({ detail, agents, reader, refresh, stage }: Props) {
  const { view, failure } = stage;
  if (!view) return failure ? <p role="alert" className="text-sm text-destructive">{failure}</p> : <p role="status" className="text-sm text-ink-2">{QA_LOADING}</p>;
  const cycle = view.cycle;
  const round = cycle?.rounds.find((candidate) => candidate.number === stage.selectedRound);
  return (
    <section aria-label={QA_STAGE_LABEL} className="space-y-8">
      {failure ? <p role="alert" className="text-sm text-destructive">{failure}</p> : null}
      <QaControls detail={detail} view={view} agents={agents} reader={reader} stage={stage} refresh={refresh} />
      {cycle ? <QaPlan plan={stage.plan} ready={planReady(cycle)} /> : null}
      {cycle ? <QaRoundList rounds={cycle.rounds} selected={stage.selectedRound} onSelect={stage.select} /> : null}
      <QaReport round={round} report={stage.report} />
    </section>
  );
}
