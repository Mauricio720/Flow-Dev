import type { TaskDetail } from "./contract";
import { PLANNING_TAB_ID, type StageTab } from "./stageTabs";
import { EXECUTION_REVIEW_TITLE, FIXING_LABEL, IMPLEMENTING_LABEL, REVIEWING_LABEL, VERDICT_LABEL, roundLimitReachedText } from "./executionReviewCopy";
import type { ExecutionReviewData, ExecutionReviewRound, ExecutionReviewState } from "./executionReviewContract";
import { dayAndMinute } from "./routeSwitchCopy";

const DIRECT_ROUTE = "direct_execution";

export function isDirectRoute(detail: TaskDetail): boolean {
  const route = detail.planning.routeSwitch?.toRoute ?? detail.planning.decision?.selectedRoute;
  return route === DIRECT_ROUTE;
}

const SEPARATOR = " · ";

const roundTotal = (round: ExecutionReviewRound) => round.fulfilled + round.pending + round.blocked;

function roundHeadline(view: ExecutionReviewData, round: ExecutionReviewRound) {
  const base = [EXECUTION_REVIEW_TITLE, `rodada ${round.round}`, VERDICT_LABEL[round.verdict]];
  if (view.state === "approved") base.push(`${round.fulfilled} de ${roundTotal(round)} critérios cumpridos`);
  if (view.state === "fixing") base.push(FIXING_LABEL);
  return base.join(SEPARATOR);
}

export function executionReviewHeadline(view: ExecutionReviewData): string {
  if (view.state === "implementing") return [EXECUTION_REVIEW_TITLE, IMPLEMENTING_LABEL].join(SEPARATOR);
  if (view.state === "reviewing") return [EXECUTION_REVIEW_TITLE, `rodada ${view.rounds.length + 1}`, REVIEWING_LABEL].join(SEPARATOR);
  const last = view.rounds.at(-1);
  return last ? roundHeadline(view, last) : EXECUTION_REVIEW_TITLE;
}

export function executionReviewNote(view: ExecutionReviewData): string | null {
  if (!view.decision) return null;
  const when = dayAndMinute(view.decision.at);
  if (view.decision.kind === "accepted") return `Pendências aceitas por ${view.decision.by} em ${when}`;
  return `Orientação enviada por ${view.decision.by} em ${when}`;
}

export function executionReviewLimitNote(view: ExecutionReviewData): string | null {
  return view.state === "blocked" && view.roundLimit !== null ? roundLimitReachedText(view.roundLimit) : null;
}

export function blockedReasonsOf(view: ExecutionReviewData) {
  const last = view.rounds.at(-1);
  return last?.verdict === "blocked" ? last.blockedReasons : [];
}

const FINAL_STATES: readonly ExecutionReviewState[] = ["approved", "accepted"];

export const isExecutionReviewFinal = (state: ExecutionReviewState) => FINAL_STATES.includes(state);

export function withExecutionReviewAttention(view: ExecutionReviewData | null, tabs: StageTab[]): StageTab[] {
  if (view?.state !== "blocked") return tabs;
  return tabs.map((tab) => (tab.id === PLANNING_TAB_ID ? { ...tab, state: "yours" } : tab));
}
