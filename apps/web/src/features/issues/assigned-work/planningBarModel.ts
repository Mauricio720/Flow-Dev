import type { TaskDetail } from "./contract";
import { awaitsOperatorAnswer, sessionStatusLabel } from "./executionModel";
import { ANALYSIS_FAILED_LABEL, AWAITING_EXPLANATION, OPERATION_STATE_LABEL, PLANNING_STATUS_LABEL } from "./planningCopy";
import { currentAction, planningLifecycle } from "./planningModel";
import { ROUTE_PURPOSES, latestSessionOf } from "./sessionStageModel";
import { PLANNING_BAR_COPY, awaitingSessionBar } from "./stageBarCopy";
import { reasonMessage } from "./taskCopy";
import { NOT_STARTED_NOTE, NOT_STARTED_TITLE } from "./workCopy";

export type PlanningBarAction = "analyze" | "retry" | "approve" | "change_route" | "start_session" | "view_terminal" | "replan" | "refresh";
export type PlanningBarModel = { headline: string; detail?: string; primary: PlanningBarAction | null; primaryDisabledReason?: string; secondary: PlanningBarAction[] };
export type PlanningBarInput = { detail: TaskDetail; started: boolean; reader: boolean };

const FAILED_OPERATION_NOTE = "A Issue publicada não foi alterada.";
const UNKNOWN_OPERATION_LABEL = "Estado da análise desconhecido";
const idle = (headline: string, detail?: string): PlanningBarModel => ({ headline, detail, primary: null, secondary: [] });

function awaitingBar({ detail, started }: PlanningBarInput): PlanningBarModel {
  const { eligibility } = detail.planning;
  const awaiting = PLANNING_STATUS_LABEL.awaiting;
  if (!eligibility.canStart) return idle(awaiting, eligibility.reason ? reasonMessage(eligibility.reason) : undefined);
  const headline = started ? { headline: awaiting, detail: AWAITING_EXPLANATION } : { headline: NOT_STARTED_TITLE, detail: NOT_STARTED_NOTE };
  return { ...headline, primary: "analyze", secondary: [] };
}

function inProgressBar({ detail }: PlanningBarInput): PlanningBarModel {
  const state = detail.planning.operation?.state;
  return idle(state ? OPERATION_STATE_LABEL[state] ?? UNKNOWN_OPERATION_LABEL : PLANNING_STATUS_LABEL.in_progress);
}

function failedBar({ detail }: PlanningBarInput): PlanningBarModel {
  const { operation } = detail.planning;
  if (!operation) return idle(ANALYSIS_FAILED_LABEL);
  return { headline: ANALYSIS_FAILED_LABEL, detail: `${reasonMessage(operation.reason, operation.detail)} ${FAILED_OPERATION_NOTE}`, primary: "retry", secondary: [] };
}

function reviewBar({ detail }: PlanningBarInput): PlanningBarModel {
  const headline = currentAction(detail) ?? PLANNING_STATUS_LABEL.review;
  if (!detail.planning.decision) return idle(headline);
  return { headline, primary: "approve", secondary: ["change_route"] };
}

function approvedHeadline({ detail, reader }: PlanningBarInput) {
  if (detail.worktree.mode === null) return PLANNING_BAR_COPY.chooseWorktree;
  const session = latestSessionOf(detail.execution.sessions, ROUTE_PURPOSES);
  return session ? sessionStatusLabel(session, { reader }) : PLANNING_BAR_COPY.approved;
}

function approvedBar(input: PlanningBarInput): PlanningBarModel {
  const { permissions } = input.detail.planning;
  const unchosen = input.detail.worktree.mode === null;
  return {
    headline: approvedHeadline(input),
    primary: permissions.canOpenTerminal ? "start_session" : null,
    primaryDisabledReason: unchosen ? PLANNING_BAR_COPY.startBlocked : undefined,
    secondary: permissions.canReplan ? ["replan"] : [],
  };
}

const LIFECYCLE_BARS = { awaiting: awaitingBar, in_progress: inProgressBar, failed: failedBar, review: reviewBar, approved: approvedBar };

function withRouteTerminal(bar: PlanningBarModel, input: PlanningBarInput): PlanningBarModel {
  const session = latestSessionOf(input.detail.execution.sessions, ROUTE_PURPOSES);
  if (!session) return bar;
  if (awaitsOperatorAnswer(session)) return { ...awaitingSessionBar(input.reader), primary: "view_terminal", secondary: [] };
  return { ...bar, secondary: ["view_terminal", ...bar.secondary] };
}

function forReader(bar: PlanningBarModel): PlanningBarModel {
  return { ...bar, primary: null, primaryDisabledReason: undefined, secondary: [] };
}

export function planningBar(input: PlanningBarInput): PlanningBarModel {
  const lifecycle = planningLifecycle(input.detail.planning);
  if (lifecycle === null || lifecycle === "unknown") return { headline: PLANNING_BAR_COPY.unknown, primary: "refresh", secondary: [] };
  const bar = LIFECYCLE_BARS[lifecycle](input);
  return withRouteTerminal(input.reader ? forReader(bar) : bar, input);
}
