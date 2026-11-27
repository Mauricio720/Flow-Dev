import type { WorkProgress, WorkProgressFacts, WorkStage, WorkStageState } from "./workProgressContracts";

const OPEN_REVIEWS = ["reviewing", "executing", "caveats", "failed"] as const;
const ACTIVE_SESSION_STATE: Record<NonNullable<WorkProgressFacts["latestSession"]>["status"], WorkStageState> = { opening: "current", running: "current", waiting: "yours", asking: "yours", interrupted: "yours", unconfirmed: "failed", ended: "done", launch_failed: "failed" };

function reviewState(facts: WorkProgressFacts): WorkStageState {
  if (facts.review!.needsAnswer) return "yours";
  if (facts.review!.state === "caveats") return "yours";
  if (facts.review!.state === "failed") return "failed";
  return "current";
}

function taskState(facts: WorkProgressFacts): WorkStageState {
  const set = facts.taskSet;
  return set?.readable && set.total > 0 && set.completed === set.total ? "done" : "current";
}

function planningState(status: string | null): WorkStageState {
  if (status === "in_progress") return "current";
  if (status === "awaiting" || status === "review") return "yours";
  if (status === "failed") return "failed";
  if (status === "approved") return "done";
  return "pending";
}

export function workStageOf(facts: WorkProgressFacts): { stage: WorkStage; stageState: WorkStageState } {
  if (facts.review && OPEN_REVIEWS.includes(facts.review.state as (typeof OPEN_REVIEWS)[number])) return { stage: "review", stageState: reviewState(facts) };
  if (facts.hasActiveSession) return { stage: "execution", stageState: facts.latestSession ? ACTIVE_SESSION_STATE[facts.latestSession.status]! : "pending" };
  if (facts.taskSet) return { stage: "tasks", stageState: taskState(facts) };
  if (facts.hasSpec) return { stage: "spec", stageState: "done" };
  if (facts.latestSession) return { stage: "execution", stageState: ACTIVE_SESSION_STATE[facts.latestSession.status]! };
  return { stage: "planning", stageState: planningState(facts.planningStatus) };
}

export function workProgressOf(facts: WorkProgressFacts): WorkProgress {
  const { stage, stageState } = workStageOf(facts);
  const tasks = facts.taskSet?.readable ? { completed: facts.taskSet.completed, total: facts.taskSet.total } : null;
  return { route: facts.route, stage, stageState, tasks, session: facts.latestSession, review: facts.review };
}
