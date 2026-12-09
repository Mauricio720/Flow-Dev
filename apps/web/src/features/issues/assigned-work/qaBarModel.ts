import type { QaCycleView, QaGetView, QaState } from "./qaContract";
import { QA_APPLYING, QA_GATE_CLOSED_MESSAGE } from "./qaCopy";
import { qaGateNote } from "./qaGateCopy";
import { qaHeadline } from "./qaHeadline";
import { qaCanStart } from "./qaModel";
import { awaitingSessionBar } from "./stageBarCopy";

export type QaBarAction = "start" | "accept" | "fix" | "retry" | "end" | "stop" | "view_terminal";
export type QaBarModel = { headline: string; detail?: string; primary: QaBarAction | null; primaryDisabledReason?: string; secondary: QaBarAction[] };
export type QaBarInput = { cycle: QaCycleView | null; gate: QaGetView["gate"]; reader: boolean };

type Actions = Pick<QaBarModel, "primary" | "secondary">;

const TERMINAL: QaBarAction = "view_terminal";
const ACTIVE_STATES: readonly QaState[] = ["reviewing", "executing"];
const DECISION_ACTIONS: Partial<Record<QaState, Actions>> = {
  caveats: { primary: "accept", secondary: ["fix"] },
  failed: { primary: "retry", secondary: ["end"] },
};

function startBar({ cycle, gate }: QaBarInput): QaBarModel {
  const note = qaGateNote(gate.reason) ?? QA_GATE_CLOSED_MESSAGE;
  const blocked = gate.open ? {} : { detail: note, primaryDisabledReason: note };
  return { headline: qaHeadline(cycle, false), primary: "start", secondary: cycle ? [TERMINAL] : [], ...blocked };
}

function activeBar(cycle: QaCycleView): QaBarModel {
  if (!cycle.needsAnswer) return { headline: qaHeadline(cycle, false), primary: null, secondary: ["stop", TERMINAL] };
  return { headline: awaitingSessionBar(false).headline, primary: TERMINAL, secondary: ["stop"] };
}

function decisionBar(cycle: QaCycleView): QaBarModel {
  const { primary, secondary } = DECISION_ACTIONS[cycle.state] ?? { primary: null, secondary: [] };
  return { headline: qaHeadline(cycle, false), primary, secondary: [...secondary, TERMINAL] };
}

export function qaBar(input: QaBarInput): QaBarModel {
  const { cycle, reader } = input;
  if (reader) return { headline: qaHeadline(cycle, true), primary: null, secondary: cycle ? [TERMINAL] : [] };
  if (cycle?.pending) return { headline: QA_APPLYING, primary: null, secondary: [] };
  if (cycle === null || qaCanStart(cycle)) return startBar(input);
  return ACTIVE_STATES.includes(cycle.state) ? activeBar(cycle) : decisionBar(cycle);
}
