import type { PlanView } from "./planContract";
import { COMPLETED_TEXT, RUNNING_TEXT, pausedByText, pausedReasonText, runningSessionText, sessionPausedText } from "./planRunCopy";

const COMPLETED = "completed";
const PAUSED = "paused";
const FIRST_POSITION = 1;
const FIRST_SENTENCE = /^([\s\S]+?\.)\s+([A-ZÀ-Ý][\s\S]*)$/;

export function canRunPlan(view: PlanView, dirty: boolean) {
  if (dirty) return false;
  if (view.run && view.run.state !== COMPLETED) return false;
  return view.items.some((item) => !item.started);
}

export function splitRunStatus(text: string): { headline: string; note: string | null } {
  const [, headline, note] = FIRST_SENTENCE.exec(text) ?? [];
  return headline && note ? { headline, note } : { headline: text, note: null };
}

export function runStatusText(view: PlanView): string | null {
  const run = view.run;
  if (!run) return null;
  if (run.state === COMPLETED) return COMPLETED_TEXT;
  if (run.state === "paused") return run.reason ? pausedReasonText(run.reason) : pausedByText(run.pausedBy ?? "");
  const position = view.items.findIndex((item) => item.id === run.currentItemId) + FIRST_POSITION;
  return position >= FIRST_POSITION ? runningSessionText(position) : RUNNING_TEXT;
}

export function sessionPauseNotice(view: PlanView | null, sessionId: string): string | null {
  const run = view?.run;
  if (!run || run.state !== PAUSED || !run.reason) return null;
  const current = view.items.find((item) => item.id === run.currentItemId);
  return current?.latestSessionId === sessionId ? sessionPausedText(run.reason) : null;
}

export function runSessionId(view: PlanView | null): string | null {
  const run = view?.run;
  if (!run || run.state === COMPLETED) return null;
  return view.items.find((item) => item.id === run.currentItemId)?.latestSessionId ?? null;
}
