import type { ExecutionSession } from "./executionContract";
import { isFinalSession } from "./executionModel";
import { manualTestFailedHeadline, manualTestFailedNoVersion, manualTestFailedWithVersion, manualTestReady, MANUAL_TEST_GENERATING_HEADLINE, MANUAL_TEST_NOT_READY, MANUAL_TEST_REASON_FALLBACK, MANUAL_TEST_REGENERATING } from "./manualTestCopy";
import type { ManualTestView } from "./manualTestContract";
import { dayAndMinute } from "./routeSwitchCopy";
import type { StageTabState } from "./stageTabs";

type LatestState = ManualTestView["latest"]["state"];

const TAB_STATES: Record<LatestState, StageTabState> = { queued: "current", generating: "current", ready: "done", failed: "failed" };
const RUNNING_STATES: readonly LatestState[] = ["queued", "generating"];
const FINISHED_STATES: readonly LatestState[] = ["ready", "failed"];

export type ManualTestBar = { state: StageTabState; headline: string };

const reasonOf = (view: ManualTestView) => view.latest.reason ?? MANUAL_TEST_REASON_FALLBACK;
const readyWhen = (view: ManualTestView) => (view.ready ? dayAndMinute(view.ready.finishedAt) : "");

export const manualTestShouldPoll = (view: ManualTestView | null) => view !== null && RUNNING_STATES.includes(view.latest.state);

export function manualTestSessions(sessions: ExecutionSession[], view: ManualTestView | null): ExecutionSession[] {
  if (!view || !FINISHED_STATES.includes(view.latest.state)) return sessions;
  return sessions.map((session) => (session.id === view.latest.sessionId && !isFinalSession(session) ? { ...session, status: "ended" } : session));
}

export function manualTestBar(view: ManualTestView): ManualTestBar {
  const state = TAB_STATES[view.latest.state];
  if (view.latest.state === "ready") return { state, headline: manualTestReady(readyWhen(view)) };
  if (view.latest.state === "failed") return { state, headline: manualTestFailedHeadline(reasonOf(view)) };
  return { state, headline: MANUAL_TEST_GENERATING_HEADLINE };
}

export function manualTestNotice(view: ManualTestView): string | null {
  const { state } = view.latest;
  if (state === "ready") return null;
  if (state === "failed") return view.ready ? manualTestFailedWithVersion(reasonOf(view), readyWhen(view)) : manualTestFailedNoVersion(reasonOf(view));
  return view.ready ? MANUAL_TEST_REGENERATING : MANUAL_TEST_NOT_READY;
}
