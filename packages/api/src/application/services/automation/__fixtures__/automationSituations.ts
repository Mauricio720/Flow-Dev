import type { AutomationSituation } from "../automationSituationTypes";

export function situation(overrides: Partial<AutomationSituation> = {}): AutomationSituation {
  return { route: "plan", busy: false, needsAnswer: false, sessionId: null, execution: { state: "completed", tasksComplete: true, planRunning: false, verdict: null, sessionId: null, sessionStatus: null, failure: null, pauseReason: null, usageLimited: null, pauseCode: null, endedByOperator: false, startedAt: new Date("2026-01-01T00:00:00Z"), endedAt: new Date("2026-01-01T01:00:00Z") }, review: { state: "accepted", round: 1, revision: 2, pending: null, partial: false, failure: null, failureCode: null, usageLimited: null, endedByOperator: false, stopReason: null, startedAt: new Date("2026-01-01T01:00:00Z"), endedAt: new Date("2026-01-01T02:00:00Z") }, qa: null, regression: null, publication: null, ...overrides };
}
