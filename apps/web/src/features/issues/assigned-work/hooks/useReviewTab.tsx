"use client";

import type { TaskDetail } from "../contract";
import { reviewIsFinal, reviewTabState } from "../reviewModel";
import { REVIEW_TAB_ID, REVIEW_TAB_LABEL, type StageTab } from "../stageTabs";
import { ReviewStage } from "../components/ReviewStage";
import type { AgentOption } from "../terminalContract";
import { useReviewStage } from "./useReviewStage";

const ACCEPTED_STATE = "accepted";
const QA_GATE_STATES: readonly string[] = ["approved", ACCEPTED_STATE];

type Input = { detail: TaskDetail; enabled: boolean; reader: boolean; refresh: () => Promise<void> };

export type ReviewTabResult = { tab: StageTab | null; open: boolean; accepted: boolean; approved: boolean; agents: AgentOption[]; stateKey: string };

export function useReviewTab({ detail, enabled, reader, refresh }: Input): ReviewTabResult {
  const scope = { projectId: detail.task.projectId, taskId: detail.task.id };
  const stage = useReviewStage(scope, enabled);
  const view = stage.view;
  const cycle = view?.cycle ?? null;
  const qaGate = { approved: cycle !== null && QA_GATE_STATES.includes(cycle.state), agents: view?.agents ?? [], stateKey: `${cycle?.id ?? "none"}:${cycle?.state ?? "none"}` };
  if (!enabled) return { tab: null, open: false, accepted: false, ...qaGate };
  const panel = <ReviewStage detail={detail} reader={reader} refresh={refresh} stage={stage} />;
  return { tab: { id: REVIEW_TAB_ID, label: REVIEW_TAB_LABEL, state: reviewTabState(cycle), panel }, open: cycle !== null && !reviewIsFinal(cycle.state), accepted: cycle?.state === ACCEPTED_STATE, ...qaGate };
}
