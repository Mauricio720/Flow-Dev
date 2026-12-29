import type { TerminalSessionStatus } from "./executionContract";
import type { PlanView } from "./planContract";
import { UNSAVED_NOTE } from "./planCopy";
import { canRunPlan, runStatusText, splitRunStatus } from "./planRunModel";
import { SPEC_BAR_COPY, awaitingSessionBar } from "./stageBarCopy";
import type { TaskSetView } from "./taskSetContract";
import { NO_TASKS_NOTE, manifestProblemNote, taskSetSummaryText } from "./taskSetCopy";
import { isSetReadable, taskSetSummary } from "./taskSetModel";

export type TasksBarAction = "generate" | "regenerate" | "view_terminal" | "run" | "pause" | "resume" | "save" | "reload";
export type TasksBarModel = { headline: string; primary: TasksBarAction | null; secondary: TasksBarAction[]; note?: string };
export type TasksBarInput = { view: TaskSetView; plan: PlanView | null; dirty: boolean; canEdit: boolean; reader: boolean; sessionStatus: TerminalSessionStatus | null };
export type SpecBarModel = TasksBarModel & { capturedAt: string | null };
export type SpecBarInput = { view: TaskSetView; reader: boolean };

const RUNNING = "running";
const PAUSED = "paused";
const toolbar = (headline: string, primary: TasksBarAction | null, secondary: TasksBarAction[]): TasksBarModel => ({ headline, primary, secondary });

function runAction(plan: PlanView | null, canEdit: boolean): TasksBarAction | null {
  if (!plan || !canEdit) return null;
  if (plan.run?.state === RUNNING) return "pause";
  if (plan.run?.state === PAUSED) return "resume";
  return canRunPlan(plan, false) ? "run" : null;
}

function readableBar({ view, plan, canEdit }: TasksBarInput): TasksBarModel {
  const summary = taskSetSummaryText(taskSetSummary(view.set!.tasks));
  const { headline, note } = splitRunStatus((plan && runStatusText(plan)) || summary);
  return { ...toolbar(headline, runAction(plan, canEdit), ["regenerate", "view_terminal"]), ...(note ? { note } : {}) };
}

function setBar(input: TasksBarInput): TasksBarModel {
  const { set } = input.view;
  if (set === null) return toolbar(NO_TASKS_NOTE, "generate", ["view_terminal"]);
  if (!isSetReadable(set)) return toolbar(manifestProblemNote(set.problem!), null, ["regenerate", "view_terminal"]);
  return readableBar(input);
}

function readerBar(input: TasksBarInput): TasksBarModel {
  const bar = setBar({ ...input, canEdit: false });
  return { ...bar, primary: null, secondary: ["view_terminal"] };
}

function awaitsAnswer({ sessionStatus, view }: TasksBarInput) {
  if (sessionStatus === "asking") return true;
  if (sessionStatus !== "waiting") return false;
  return view.set === null || !isSetReadable(view.set);
}

export function tasksBar(input: TasksBarInput): TasksBarModel {
  if (awaitsAnswer(input)) return toolbar(awaitingSessionBar(input.reader).headline, "view_terminal", []);
  if (input.reader) return readerBar(input);
  if (input.dirty) return toolbar(UNSAVED_NOTE, "save", ["reload"]);
  return setBar(input);
}

export function specBar({ view, reader }: SpecBarInput): SpecBarModel {
  const capturedAt = view.specs[0]?.updatedAt ?? null;
  const canGenerate = !reader && view.set === null;
  return { ...toolbar(SPEC_BAR_COPY.captured, canGenerate ? "generate" : null, ["view_terminal"]), capturedAt };
}
