import type { AutomationSituation } from "../src/application/services/automation/automationSituationTypes";

export function completedPlanSituation(): AutomationSituation {
  return { route: "plan", busy: false, needsAnswer: false, sessionId: null, execution: { state: "completed", tasksComplete: true, planRunning: false, verdict: null, sessionId: null, sessionStatus: null, failure: null, pauseReason: null, usageLimited: null, pauseCode: null, endedByOperator: false, startedAt: null, endedAt: new Date("2026-12-26T12:00:00Z") }, review: null, qa: null, regression: null, publication: null };
}
