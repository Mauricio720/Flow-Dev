"use client";

import { useState, type ReactNode } from "react";
import { RegressionControls } from "../components/RegressionControls";
import { RegressionSessionButton } from "../components/RegressionSessionButton";
import { RegressionStage } from "../components/RegressionStage";
import type { TaskDetail } from "../contract";
import { regressionBar } from "../regressionBarModel";
import { REGRESSION_LOADING } from "../regressionCopy";
import { regressionIsDecided, regressionIsFinal, regressionStateKey, regressionTabState, regressionTabVisible } from "../regressionModel";
import type { RegressionRerun } from "../regressionRerunContext";
import type { StageBarContent } from "../stageBarContract";
import { stateBar } from "../stageBarCopy";
import { REGRESSION_TAB_ID, REGRESSION_TAB_LABEL, type StageTab } from "../stageTabs";
import type { AgentOption, TerminalScope } from "../terminalContract";
import { useRegressionTab, type RegressionTab } from "./useRegressionTab";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

type Input = { detail: TaskDetail; enabled: boolean; reviewFinished: boolean; refreshKey: string; agents: AgentOption[]; reader: boolean; refresh: () => Promise<void> };
type BarInput = Pick<Input, "detail" | "agents" | "reader" | "refresh"> & { stage: RegressionTab; message: string | null; onMessage: (message: string | null) => void };
export type RegressionStageResult = { tab: StageTab | null; open: boolean; stateKey: string; settled: boolean; rerun: RegressionRerun | null };

const HIDDEN: RegressionStageResult = { tab: null, open: false, stateKey: regressionStateKey(null), settled: false, rerun: null };

const alertOf = (message: string | null): ReactNode => (message ? <p role="alert" className="text-sm text-destructive">{message}</p> : null);

function regressionBarContent({ detail, agents, reader, refresh, stage, message, onMessage }: BarInput): StageBarContent {
  const { view } = stage;
  const notice = alertOf(message ?? stage.failure);
  if (!view) return { ...stateBar(regressionTabState(null), reader), message: notice };
  const model = regressionBar({ view, reader });
  const readerTerminal = view.cycle ? <RegressionSessionButton detail={detail} cycle={view.cycle} onMissing={refresh} /> : null;
  const primary = reader ? readerTerminal : <RegressionControls detail={detail} view={view} agents={agents} stage={stage} refresh={refresh} onMessage={onMessage} />;
  return { headline: model.headline, detail: model.detail === model.disabledReason ? undefined : model.detail, message: notice, primary };
}

function panelOf(scope: TerminalScope, stage: RegressionTab): ReactNode {
  if (stage.view) return <RegressionStage scope={scope} cycle={stage.view.cycle} stage={stage} />;
  return stage.failure ? null : <LoadingSkeleton label={REGRESSION_LOADING} shape="document" />;
}

function rerunOf({ reader, agents, stage }: Pick<BarInput, "reader" | "agents" | "stage">): RegressionRerun | null {
  return reader || !stage.view?.cycle ? null : { view: stage.view, agents, start: stage.start };
}

export function useRegressionStageTab({ detail, enabled, reviewFinished, refreshKey, agents, reader, refresh }: Input): RegressionStageResult {
  const scope = { projectId: detail.task.projectId, taskId: detail.task.id };
  const stage = useRegressionTab(scope, refreshKey, enabled);
  const [message, setMessage] = useState<string | null>(null);
  const cycle = stage.view?.cycle ?? null;
  if (!enabled || !regressionTabVisible({ cycle, reviewFinished })) return HIDDEN;
  const bar = regressionBarContent({ detail, agents, reader, refresh, stage, message, onMessage: setMessage });
  const tab = { id: REGRESSION_TAB_ID, label: REGRESSION_TAB_LABEL, state: regressionTabState(cycle), bar, panel: panelOf(scope, stage) };
  return { tab, open: cycle !== null && !regressionIsFinal(cycle.state), stateKey: regressionStateKey(cycle), settled: cycle !== null && regressionIsDecided(cycle.state), rerun: rerunOf({ reader, agents, stage }) };
}
