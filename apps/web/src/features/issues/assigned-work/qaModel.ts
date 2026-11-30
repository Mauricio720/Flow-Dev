import type { StageTabState } from "./stageTabs";
import type { QaAction, QaCycleView, QaGetView, QaRoundView, QaState } from "./qaContract";

const FINAL_STATES: readonly QaState[] = ["approved", "accepted", "stopped"];
const PLANNING_ROLE = "qa_plan";
const ACTIONS: Record<QaState, QaAction[]> = { reviewing: ["stop"], executing: ["stop"], caveats: ["accept", "fix"], failed: ["retry", "stop"], approved: [], accepted: [], stopped: [] };

export const qaIsFinal = (state: QaState) => FINAL_STATES.includes(state);

export function qaShouldPoll(view: QaGetView | null): boolean {
  const cycle = view?.cycle;
  if (!cycle) return false;
  return !qaIsFinal(cycle.state) || cycle.pending;
}

export function defaultQaRound(rounds: QaRoundView[]): number | null {
  const withReport = rounds.filter((round) => round.reportPath !== null && round.verdict !== null);
  return withReport.length === 0 ? null : Math.max(...withReport.map((round) => round.number));
}

export const reportKeyOf = (cycleId: string, round: QaRoundView) => `${cycleId}:${round.number}:${round.reportVersionId ?? round.reportPath}`;
export const planReady = (cycle: QaCycleView) => cycle.stepRole !== PLANNING_ROLE;

export function planKeyOf(cycle: QaCycleView): string | null {
  if (!planReady(cycle)) return null;
  return `${cycle.id}:${cycle.stepRole}:${cycle.rounds.map((round) => round.reportVersionId ?? "-").join(",")}`;
}

export const qaActions = (cycle: QaCycleView): QaAction[] => (cycle.pending ? [] : ACTIONS[cycle.state]);
export const qaCanStart = (cycle: QaCycleView | null) => cycle === null || qaIsFinal(cycle.state);

const TAB_STATE: Record<QaState, StageTabState> = { reviewing: "current", executing: "current", caveats: "yours", failed: "failed", approved: "done", accepted: "done", stopped: "pending" };

export function qaTabState(cycle: QaCycleView | null): StageTabState {
  if (cycle === null) return "pending";
  if (!qaIsFinal(cycle.state) && cycle.needsAnswer) return "yours";
  return TAB_STATE[cycle.state];
}

export const qaTabVisible = (input: { cycle: QaCycleView | null; reviewApproved: boolean }) => input.cycle !== null || input.reviewApproved;
