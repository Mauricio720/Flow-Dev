import { TaskError } from "../../tasks/taskErrors";
import type { CycleTransition, ReviewAction, ReviewCycleState, ReviewVerdict } from "../reviewCycleTypes";
import type { RegressionRole, RegressionStage } from "./regressionStageValidation";

export type RegressionPosition = { state: ReviewCycleState; role: RegressionRole; round: number };
const ACTIONS: Partial<Record<ReviewCycleState, ReviewAction[]>> = {
  reviewing: ["stop"], executing: ["stop"], caveats: ["accept", "fix"], failed: ["retry", "accept", "stop"], approved: ["retry", "accept"], accepted: ["retry", "accept"],
};

function transition(state: ReviewCycleState, role: RegressionRole, round: number, verdict: ReviewVerdict | null = null, ends = false): CycleTransition {
  return { state, role, round, verdict, ends };
}

function invalid(): never { throw new TaskError("review_action_invalid"); }

export function allowedRegressionActions(state: ReviewCycleState, role: RegressionRole = "regression"): ReviewAction[] {
  if (state === "failed" && role === "integrate") return ["retry", "stop"];
  return [...(ACTIONS[state] ?? [])];
}

export function applyRegressionAction(position: RegressionPosition, action: ReviewAction): CycleTransition {
  if (!allowedRegressionActions(position.state, position.role).includes(action)) return invalid();
  if (action === "stop") return transition("stopped", position.role, position.round, null, true);
  if (action === "accept") return transition("accepted", position.role, position.round, null, true);
  if (action === "fix") return transition("executing", "execute", position.round);
  if (position.state === "failed") return transition(position.role === "execute" ? "executing" : "reviewing", position.role === "integrate" ? "regression" : position.role, position.round);
  return transition("reviewing", "regression", position.round + 1);
}

function regressionStage(position: RegressionPosition, stage: RegressionStage): CycleTransition {
  if (stage === "aprovada") return transition("approved", "regression", position.round, "approved", true);
  if (stage === "quebras") return transition("caveats", "regression", position.round, "caveats");
  if (stage === "bloqueada") return transition("failed", "regression", position.round);
  return invalid();
}

export function applyRegressionStage(position: RegressionPosition, stage: RegressionStage): CycleTransition {
  if (position.role === "integrate" && stage === "integrada" && (position.state === "executing" || position.state === "failed")) return transition("reviewing", "regression", position.round);
  if (position.role === "integrate" && stage === "bloqueada" && position.state === "executing") return transition("failed", "integrate", position.round);
  if (position.role === "execute" && stage === "regressao" && (position.state === "executing" || position.state === "failed")) return transition("reviewing", "regression", position.round + 1);
  if (position.role === "regression" && (position.state === "reviewing" || position.state === "failed") && stage !== "regressao") return regressionStage(position, stage);
  return invalid();
}
