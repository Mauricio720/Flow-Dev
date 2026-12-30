import { formatMoment } from "@/lib/tasks/formatMoment";
import { INTEGRATION_AWAITING_ANSWER } from "./integrationCopy";
import { qaGateNote } from "./qaGateCopy";
import type { RegressionCycleView, RegressionGetView, RegressionState } from "./regressionContract";
import { REGRESSION_APPLYING, REGRESSION_AWAITING_ANSWER, regressionAcceptedBy, regressionRoundLabel, regressionStoppedDetail } from "./regressionCopy";
import { regressionCodeNote, regressionIsDecided, regressionIsIntegrating, regressionStateLabel } from "./regressionModel";
import { AWAITING_OPERATOR_HEADLINE } from "./stageBarCopy";

export type RegressionBarAction = "start" | "rerun" | "fix" | "accept" | "retry" | "accept_without_result" | "accept_changes" | "stop";
export type RegressionBarModel = { headline: string; detail?: string; actions: RegressionBarAction[]; terminal: boolean; awaiting: boolean; disabledReason?: string };
export type RegressionBarInput = { view: Pick<RegressionGetView, "gate" | "cycle">; reader: boolean };

const ACTIVE_STATES: readonly RegressionState[] = ["reviewing", "executing"];
const START_ACTIONS: readonly RegressionBarAction[] = ["start", "rerun"];
const FAILED_INTEGRATION_ACTIONS: RegressionBarAction[] = ["retry", "stop"];
const STATE_ACTIONS: Record<RegressionState, RegressionBarAction[]> = {
  reviewing: ["stop"], executing: ["stop"], caveats: ["fix", "accept"], failed: ["retry", "accept_without_result", "stop"], approved: ["rerun"], accepted: ["rerun"], stopped: ["start"],
};

function actionsOf(cycle: RegressionCycleView | null): RegressionBarAction[] {
  if (cycle === null) return ["start"];
  if (cycle.pending) return [];
  if (regressionIsDecided(cycle.state) && cycle.code === "changed") return ["rerun", "accept_changes"];
  if (cycle.state === "failed" && regressionIsIntegrating(cycle)) return FAILED_INTEGRATION_ACTIONS;
  return STATE_ACTIONS[cycle.state];
}

function acceptedDetail(cycle: RegressionCycleView) {
  if (cycle.state !== "accepted" || !cycle.endedBy || !cycle.endedAt) return null;
  return regressionAcceptedBy(cycle.endedBy, formatMoment(cycle.endedAt));
}

function detailOf(cycle: RegressionCycleView): string {
  if (cycle.state === "failed" && cycle.failure) return cycle.failure;
  if (cycle.state === "failed" && cycle.integration?.failure) return cycle.integration.failure;
  if (cycle.state === "stopped") return cycle.stopReason ?? regressionStoppedDetail(cycle.round);
  const notes = [acceptedDetail(cycle), regressionCodeNote(cycle)].filter((note) => note !== null);
  return notes.length > 0 ? notes.join(". ") : regressionRoundLabel(cycle.round);
}

function headlineOf(cycle: RegressionCycleView | null, reader: boolean) {
  if (cycle?.pending) return REGRESSION_APPLYING;
  const waiting = cycle !== null && (cycle.state === "caveats" || (ACTIVE_STATES.includes(cycle.state) && cycle.needsAnswer));
  if (!waiting) return regressionStateLabel(cycle);
  if (reader) return AWAITING_OPERATOR_HEADLINE;
  if (cycle.state === "caveats") return regressionStateLabel(cycle);
  return regressionIsIntegrating(cycle) ? INTEGRATION_AWAITING_ANSWER : REGRESSION_AWAITING_ANSWER;
}

export function regressionBar({ view, reader }: RegressionBarInput): RegressionBarModel {
  const { cycle, gate } = view;
  const actions = reader ? [] : actionsOf(cycle);
  const blocked = !gate.open && actions.some((action) => START_ACTIONS.includes(action));
  const disabledReason = blocked ? qaGateNote(gate.reason) ?? undefined : undefined;
  const awaiting = cycle !== null && ACTIVE_STATES.includes(cycle.state) && cycle.needsAnswer;
  const detail = cycle ? detailOf(cycle) : disabledReason;
  const terminal = cycle !== null && !cycle.pending && !(cycle.state === "failed" && regressionIsIntegrating(cycle));
  return { headline: headlineOf(cycle, reader), detail, actions, terminal, awaiting, disabledReason };
}
