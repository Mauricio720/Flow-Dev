"use client";

import { useState, type ReactNode } from "react";
import { ReviewActions } from "../components/ReviewActions";
import { ReviewRetryField } from "../components/ReviewRetryField";
import { ReviewSessionButton } from "../components/ReviewSessionButton";
import { reviewSubTabs } from "../components/ReviewStage";
import type { TaskDetail } from "../contract";
import { reviewBar } from "../reviewBarModel";
import type { ReviewRoundView } from "../reviewContract";
import { REVIEW_LOADING } from "../reviewCopy";
import { reviewIsFinal, reviewTabState } from "../reviewModel";
import type { StageBarContent } from "../stageBarContract";
import { stateBar } from "../stageBarCopy";
import { REVIEW_TAB_ID, REVIEW_TAB_LABEL, type StageTab } from "../stageTabs";
import type { AgentOption } from "../terminalContract";
import { useReviewRequest } from "./useReviewRequest";
import { useReviewRetryChoice } from "./useReviewRetryChoice";
import { useReviewRounds } from "./useReviewRounds";
import { useReviewStage, type ReviewStage } from "./useReviewStage";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

const ACCEPTED_STATE = "accepted";
const QA_GATE_STATES: readonly string[] = ["approved", ACCEPTED_STATE];

type Input = { detail: TaskDetail; enabled: boolean; reader: boolean; refresh: () => Promise<void> };
const NO_ROUNDS: ReviewRoundView[] = [];
type RetryChoice = ReturnType<typeof useReviewRetryChoice>;
type BarInput = Input & { stage: ReviewStage; message: string | null; controls: ReturnType<typeof useReviewRequest>; retry: RetryChoice };

export type ReviewTabResult = { tab: StageTab | null; open: boolean; accepted: boolean; approved: boolean; agents: AgentOption[]; stateKey: string; rounds: ReviewRoundView[] };

const alertOf = (message: string | null): ReactNode => (message ? <p role="alert" className="text-sm text-destructive">{message}</p> : null);

function reviewBarContent({ detail, reader, refresh, stage, message, controls, retry }: BarInput): StageBarContent {
  const { view } = stage;
  const notice = alertOf(message ?? stage.failure);
  if (!view) return { ...stateBar(reviewTabState(null), reader), message: notice };
  const model = reviewBar({ cycle: view.cycle, reader });
  const readerTerminal = view.cycle ? <ReviewSessionButton detail={detail} step={view.cycle.step} onMissing={refresh} /> : null;
  const primary = reader ? readerTerminal : <ReviewActions detail={detail} view={view} stage={stage} refresh={refresh} controls={controls} retryChoice={retry?.value} />;
  const field = model.primary === "retry" && retry ? <ReviewRetryField cycle={retry.cycle} agents={view.agents} value={retry.value} disabled={controls.busy} onChange={retry.change} /> : null;
  return { headline: model.headline, message: field ? <>{field}{notice}</> : notice, primary };
}

export function useReviewTab(input: Input): ReviewTabResult {
  const { detail, enabled } = input;
  const scope = { projectId: detail.task.projectId, taskId: detail.task.id };
  const stage = useReviewStage(scope, enabled);
  const [message, setMessage] = useState<string | null>(null);
  const cycle = stage.view?.cycle ?? null;
  const rounds = useReviewRounds(scope, cycle);
  const controls = useReviewRequest({ cycle, request: stage.request, onMessage: setMessage });
  const retry = useReviewRetryChoice(cycle);
  const gate = { approved: cycle !== null && QA_GATE_STATES.includes(cycle.state), agents: stage.view?.agents ?? [], stateKey: `${cycle?.id ?? "none"}:${cycle?.state ?? "none"}`, rounds: cycle?.rounds ?? NO_ROUNDS };
  if (!enabled) return { tab: null, open: false, accepted: false, ...gate };
  const bar = reviewBarContent({ ...input, stage, message, controls, retry });
  const subTabs = stage.view ? reviewSubTabs({ detail, view: stage.view, rounds }) : undefined;
  const panel = subTabs || stage.failure ? null : <LoadingSkeleton label={REVIEW_LOADING} shape="document" />;
  const tab = { id: REVIEW_TAB_ID, label: REVIEW_TAB_LABEL, state: reviewTabState(cycle), bar, panel, subTabs };
  return { tab, open: cycle !== null && !reviewIsFinal(cycle.state), accepted: cycle?.state === ACCEPTED_STATE, ...gate };
}
