import { agentChoiceLabel, agentLabel } from "./agentChoiceCopy";
import type { TaskDetail } from "./contract";
import type { ReviewAction, ReviewBatchView, ReviewCycleView, ReviewGetView, ReviewState } from "./reviewContract";
import type { AgentChoice } from "./terminalContract";
import { REVIEW_AWAITING_ANSWER, REVIEW_NOT_STARTED, caveatsHeadline, executingWith, failedRoundHeadline, fixingBatchWith, fixingWholeReportWith, reviewingWith, reviewsAgainstCriteria, reviewsAgainstIssue, roundPrefix } from "./reviewCopy";
import type { StageTabState } from "./stageTabs";

const FINAL_STATES: readonly ReviewState[] = ["approved", "accepted", "stopped"];
const ASKING_STATUS = "asking";
const OPERATOR_STOP_REASON = null;
const DIRECT_ROUTE = "direct_execution";
const ROUTE_PURPOSE = "route";
const TASKS_BASIS = "tasks";
const APPROVED_VERDICT = "approved";
const EXECUTE_ROLE = "execute";
const RETRYABLE_BATCH_STATES: readonly ReviewBatchView["state"][] = ["failed", "running"];
const TAB_STATE: Record<ReviewState, StageTabState> = { reviewing: "current", executing: "current", caveats: "yours", failed: "failed", approved: "yours", accepted: "done", stopped: "pending" };
const ACTIONS: Record<ReviewState, ReviewAction[]> = { reviewing: ["stop"], executing: ["stop"], caveats: ["accept", "fix"], failed: ["retry", "stop"], approved: ["accept"], accepted: [], stopped: [] };

export const reviewIsFinal = (state: ReviewState) => FINAL_STATES.includes(state);
export const reviewNeedsAnswer = (cycle: ReviewCycleView) => !reviewIsFinal(cycle.state) && cycle.step.sessionStatus === ASKING_STATUS;
export const reviewActions = (cycle: ReviewCycleView): ReviewAction[] => (cycle.pendingAction ? [] : ACTIONS[cycle.state]);
export function reviewRetryBatch(cycle: ReviewCycleView): ReviewBatchView | null {
  if (cycle.step.role !== EXECUTE_ROLE) return null;
  const round = cycle.rounds.find(({ number }) => number === cycle.round);
  return round?.batches.find(({ state }) => RETRYABLE_BATCH_STATES.includes(state)) ?? null;
}

export function reviewRetryChoice(cycle: ReviewCycleView): AgentChoice {
  if (cycle.step.role !== EXECUTE_ROLE) return cycle.reviewer;
  return reviewRetryBatch(cycle)?.choice ?? cycle.fixes.default;
}

export const reviewCanStart = (cycle: ReviewCycleView | null) => cycle === null || reviewIsFinal(cycle.state);

export function reviewTabState(cycle: ReviewCycleView | null): StageTabState {
  if (cycle === null) return "pending";
  if (reviewNeedsAnswer(cycle)) return "yours";
  return TAB_STATE[cycle.state];
}

function activeHeadline(cycle: ReviewCycleView, reader: boolean) {
  if (reviewNeedsAnswer(cycle)) return `${roundPrefix(cycle.round)}${reader ? "Aguardando a pessoa operadora" : REVIEW_AWAITING_ANSWER}`;
  if (cycle.state === "reviewing") return reviewingWith(cycle.round, agentChoiceLabel(cycle.reviewer));
  return executingHeadline(cycle);
}

function executingHeadline(cycle: ReviewCycleView) {
  const batch = cycle.step.batch;
  if (!batch) return executingWith(cycle.round, agentChoiceLabel(cycle.fixes.default));
  if (batch.number === null) return fixingWholeReportWith(cycle.round, agentLabel(batch.agent));
  return fixingBatchWith(cycle.round, batch, agentLabel(batch.agent));
}

function acceptedHeadline(cycle: ReviewCycleView) {
  const lastVerdict = cycle.rounds.at(-1)?.verdict;
  if (lastVerdict === APPROVED_VERDICT) return `Revisão aceita na rodada ${cycle.round}`;
  return `Ressalvas aceitas na rodada ${cycle.round}`;
}

function stoppedHeadline(cycle: ReviewCycleView) {
  if (cycle.stopReason === OPERATOR_STOP_REASON) return `Parada por você na rodada ${cycle.round}`;
  return `Parada na rodada ${cycle.round}: ${cycle.stopReason}`;
}

export function reviewHeadline(cycle: ReviewCycleView | null, reader: boolean): string {
  if (cycle === null) return REVIEW_NOT_STARTED;
  if (cycle.state === "reviewing" || cycle.state === "executing") return activeHeadline(cycle, reader);
  if (cycle.state === "approved") return `Aprovada na rodada ${cycle.round}`;
  if (cycle.state === "accepted") return acceptedHeadline(cycle);
  if (cycle.state === "caveats") return caveatsHeadline(cycle.round);
  if (cycle.state === "failed") return `${failedRoundHeadline(cycle.round)}: ${cycle.failure}`;
  return stoppedHeadline(cycle);
}

export function directReviewAvailable(detail: TaskDetail): boolean {
  const route = detail.planning.routeSwitch?.toRoute ?? detail.planning.decision?.selectedRoute;
  return route === DIRECT_ROUTE && detail.execution.sessions.some((session) => session.purpose === ROUTE_PURPOSE);
}

export const reviewIsDirect = (view: ReviewGetView) => view.basis !== TASKS_BASIS;
export const reviewCriteriaMissing = (view: ReviewGetView) => reviewIsDirect(view) && view.criteria === null;

export function reviewBasisLine(view: ReviewGetView, issueNumber: number | null): string | null {
  const basis = view.cycle?.basis ?? view.basis;
  if (issueNumber === null) return null;
  if (basis === "criteria") {
    const criteriaPath = view.cycle ? view.cycle.criteriaPath : view.criteria?.path;
    if (criteriaPath) return reviewsAgainstCriteria(issueNumber, criteriaPath);
  }
  if (basis === "issue") return reviewsAgainstIssue(issueNumber);
  return null;
}
