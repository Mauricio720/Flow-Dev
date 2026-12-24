import { blockReasonText } from "./publicationCopy";
import type { RegressionCycleView, RegressionGetView, RegressionRoundView, RegressionState } from "./regressionContract";
import { REGRESSION_NOT_STARTED, REGRESSION_STATE_LABEL } from "./regressionCopy";
import type { StageTabState } from "./stageTabs";

const FINAL_STATES: readonly RegressionState[] = ["approved", "accepted", "stopped"];
const DECIDED_STATES: readonly RegressionState[] = ["approved", "accepted"];
const TAB_STATE: Record<RegressionState, StageTabState> = { reviewing: "current", executing: "current", caveats: "yours", failed: "failed", approved: "done", accepted: "done", stopped: "pending" };

export const regressionIsFinal = (state: RegressionState) => FINAL_STATES.includes(state);
export const regressionIsDecided = (state: RegressionState) => DECIDED_STATES.includes(state);
export const regressionStateLabel = (cycle: RegressionCycleView | null) => (cycle ? REGRESSION_STATE_LABEL[cycle.state] : REGRESSION_NOT_STARTED);
export const regressionTabVisible = (input: { cycle: RegressionCycleView | null; reviewFinished: boolean }) => input.cycle !== null || input.reviewFinished;
export const regressionStateKey = (cycle: RegressionCycleView | null) => (cycle ? `${cycle.id}:${cycle.state}:${cycle.code}` : "none");

export function regressionShouldPoll(view: RegressionGetView | null): boolean {
  const cycle = view?.cycle;
  if (!cycle) return false;
  return !regressionIsFinal(cycle.state) || cycle.pending;
}

export function regressionCodeNote(cycle: RegressionCycleView): string | null {
  if (!regressionIsDecided(cycle.state) || cycle.code === "current") return null;
  return blockReasonText(cycle.code === "changed" ? "regression_stale" : "regression_unknown");
}

export function regressionTabState(cycle: RegressionCycleView | null): StageTabState {
  if (cycle === null) return "pending";
  if (!regressionIsFinal(cycle.state) && cycle.needsAnswer) return "yours";
  return regressionCodeNote(cycle) ? "yours" : TAB_STATE[cycle.state];
}

export function defaultRegressionRound(rounds: RegressionRoundView[]): number | null {
  const withReport = rounds.filter((round) => round.reportVersionId !== null && round.verdict !== null);
  return withReport.length === 0 ? null : Math.max(...withReport.map((round) => round.number));
}
