"use client";

import { useState, type ReactNode } from "react";
import { QaControls } from "../components/QaControls";
import { QaSessionButton } from "../components/QaSessionButton";
import { qaSubTabs } from "../components/QaStage";
import type { TaskDetail } from "../contract";
import { qaBar } from "../qaBarModel";
import type { QaRoundView } from "../qaContract";
import { QA_LOADING } from "../qaCopy";
import { qaIsFinal, qaTabState, qaTabVisible } from "../qaModel";
import type { StageBarContent } from "../stageBarContract";
import { stateBar } from "../stageBarCopy";
import { QA_TAB_ID, QA_TAB_LABEL, type StageTab } from "../stageTabs";
import type { AgentOption } from "../terminalContract";
import { useQaTab, type QaTab } from "./useQaTab";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

const NO_ROUNDS: QaRoundView[] = [];
type Input = { detail: TaskDetail; enabled: boolean; reviewApproved: boolean; reviewKey: string; agents: AgentOption[]; reader: boolean; refresh: () => Promise<void> };
type BarInput = Pick<Input, "detail" | "agents" | "reader" | "refresh"> & { stage: QaTab; message: string | null; onMessage: (message: string | null) => void };

const alertOf = (message: string | null): ReactNode => (message ? <p role="alert" className="text-sm text-destructive">{message}</p> : null);

function qaBarContent({ detail, agents, reader, refresh, stage, message, onMessage }: BarInput): StageBarContent {
  const { view } = stage;
  const notice = alertOf(message ?? stage.failure);
  if (!view) return { ...stateBar(qaTabState(null), reader), message: notice };
  const model = qaBar({ cycle: view.cycle, gate: view.gate, reader });
  const detailText = model.detail === model.primaryDisabledReason ? undefined : model.detail;
  const readerTerminal = view.cycle ? <QaSessionButton detail={detail} cycle={view.cycle} onMissing={refresh} /> : null;
  const primary = reader ? readerTerminal : <QaControls detail={detail} view={view} agents={agents} stage={stage} refresh={refresh} onMessage={onMessage} />;
  return { headline: model.headline, detail: detailText, message: notice, primary };
}

export function useQaStageTab({ detail, enabled, reviewApproved, reviewKey, agents, reader, refresh }: Input): { tab: StageTab | null; open: boolean; rounds: QaRoundView[] } {
  const scope = { projectId: detail.task.projectId, taskId: detail.task.id };
  const stage = useQaTab(scope, reviewKey, enabled);
  const [message, setMessage] = useState<string | null>(null);
  const cycle = stage.view?.cycle ?? null;
  const rounds = cycle?.rounds ?? NO_ROUNDS;
  if (!enabled || !qaTabVisible({ cycle, reviewApproved })) return { tab: null, open: false, rounds };
  const bar = qaBarContent({ detail, agents, reader, refresh, stage, message, onMessage: setMessage });
  const subTabs = stage.view ? qaSubTabs({ scope, view: stage.view, stage }) : undefined;
  const panel = subTabs || stage.failure ? null : <LoadingSkeleton label={QA_LOADING} shape="document" />;
  const state = qaTabState(cycle);
  return { tab: { id: QA_TAB_ID, label: QA_TAB_LABEL, state, bar, panel, subTabs }, open: cycle !== null && !qaIsFinal(cycle.state), rounds };
}
