import type { ExecutionSession } from "./executionContract";
import { executionTabState, isFinalSession } from "./executionModel";
import { PLANNING_TAB_ID, PUBLICATION_TAB_ID, REVIEW_TAB_ID, SPEC_TAB_ID, TASKS_TAB_ID, type StageTab } from "./stageTabs";

type SessionPurpose = ExecutionSession["purpose"];

export const ROUTE_PURPOSES: readonly SessionPurpose[] = ["route"];
export const GENERATE_PURPOSES: readonly SessionPurpose[] = ["generate_tasks"];
export const REVIEW_PURPOSES: readonly SessionPurpose[] = ["review", "review_execute"];

const TAB_PURPOSES: Record<string, readonly SessionPurpose[]> = {
  [PLANNING_TAB_ID]: ROUTE_PURPOSES,
  [SPEC_TAB_ID]: ROUTE_PURPOSES,
  [TASKS_TAB_ID]: [...GENERATE_PURPOSES, "plan_item"],
  [REVIEW_TAB_ID]: REVIEW_PURPOSES,
  [PUBLICATION_TAB_ID]: ["publish"],
};

const PURPOSE_TABS: Record<SessionPurpose, readonly string[]> = {
  route: [PLANNING_TAB_ID],
  generate_tasks: [TASKS_TAB_ID, SPEC_TAB_ID],
  plan_item: [TASKS_TAB_ID],
  review: [REVIEW_TAB_ID],
  review_execute: [REVIEW_TAB_ID],
  publish: [PUBLICATION_TAB_ID],
};

export function latestSessionOf(sessions: ExecutionSession[], purposes: readonly SessionPurpose[]): ExecutionSession | null {
  return sessions.find((session) => purposes.includes(session.purpose)) ?? null;
}

export function activeSessionTabIds(sessions: ExecutionSession[]): readonly string[] {
  const active = sessions.find((session) => !isFinalSession(session));
  return active ? PURPOSE_TABS[active.purpose] : [];
}

function tabNeedsYou(sessions: ExecutionSession[], tabId: string) {
  const purposes = TAB_PURPOSES[tabId] ?? [];
  return sessions.some((session) => purposes.includes(session.purpose) && executionTabState(session) === "yours");
}

type SettledInput = { hasSpec: boolean; hasSet: boolean; sessions: ExecutionSession[] };

export function settledStageTabIds({ hasSpec, hasSet, sessions }: SettledInput): readonly string[] {
  const tasksStarted = hasSet || latestSessionOf(sessions, GENERATE_PURPOSES) !== null;
  return [...(hasSpec ? [PLANNING_TAB_ID] : []), ...(tasksStarted ? [SPEC_TAB_ID] : [])];
}

export function withSessionAttention(tabs: StageTab[], sessions: ExecutionSession[], settled: readonly string[] = []): StageTab[] {
  return tabs.map((tab) => (!settled.includes(tab.id) && tabNeedsYou(sessions, tab.id) ? { ...tab, state: "yours" } : tab));
}
