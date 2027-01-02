import type { ExecutionSessionRow } from "../../database/dao/terminalExecutionDao";
import type { SessionPurposeKind } from "../../terminal/sessionPurposeKind";

export const WORK_TIME_STAGES = ["planning", "spec", "direct_execution", "tasks", "review", "qa", "manual_test", "regression", "publication"] as const;

export type WorkTimeStage = (typeof WORK_TIME_STAGES)[number];
export type StageTime = { stage: WorkTimeStage; ms: number };

const DIRECT_ROUTE = "direct_execution";
const ROUTE_PURPOSE = "route";

const PURPOSE_STAGES: Record<Exclude<SessionPurposeKind, typeof ROUTE_PURPOSE>, WorkTimeStage> = {
  generate_tasks: "tasks",
  plan_item: "tasks",
  review: "review",
  review_execute: "review",
  execution_review: "review",
  qa: "qa",
  qa_execute: "qa",
  manual_test: "manual_test",
  regression: "regression",
  regression_execute: "regression",
  publish: "publication",
  map_reconciliation: "publication",
};

export function stageOfSession({ purpose, route, switchedTo }: Pick<ExecutionSessionRow, "purpose" | "route" | "switchedTo">): WorkTimeStage {
  if (purpose !== ROUTE_PURPOSE) return PURPOSE_STAGES[purpose];
  return route === DIRECT_ROUTE || switchedTo === DIRECT_ROUTE ? "direct_execution" : "spec";
}

export function executedStages(times: StageTime[]): StageTime[] {
  const totals = WORK_TIME_STAGES.map((stage) => ({ stage, ms: times.filter((time) => time.stage === stage).reduce((total, time) => total + time.ms, 0) }));
  return totals.filter((total) => total.ms > 0);
}
