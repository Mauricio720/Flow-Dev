"use client";

import { QaStage } from "../components/QaStage";
import type { TaskDetail } from "../contract";
import { qaIsFinal, qaTabState, qaTabVisible } from "../qaModel";
import { QA_TAB_ID, QA_TAB_LABEL, type StageTab } from "../stageTabs";
import type { AgentOption } from "../terminalContract";
import { useQaTab } from "./useQaTab";

type Input = { detail: TaskDetail; enabled: boolean; reviewApproved: boolean; reviewKey: string; agents: AgentOption[]; reader: boolean; refresh: () => Promise<void> };

export function useQaStageTab({ detail, enabled, reviewApproved, reviewKey, agents, reader, refresh }: Input): { tab: StageTab | null; open: boolean } {
  const stage = useQaTab({ projectId: detail.task.projectId, taskId: detail.task.id }, reviewKey, enabled);
  const cycle = stage.view?.cycle ?? null;
  if (!enabled || !qaTabVisible({ cycle, reviewApproved })) return { tab: null, open: false };
  const panel = <QaStage detail={detail} agents={agents} reader={reader} refresh={refresh} stage={stage} />;
  return { tab: { id: QA_TAB_ID, label: QA_TAB_LABEL, state: qaTabState(cycle), panel }, open: cycle !== null && !qaIsFinal(cycle.state) };
}
