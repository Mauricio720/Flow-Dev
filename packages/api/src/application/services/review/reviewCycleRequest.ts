import type { ReviewCycleDao } from "../../database/dao/reviewCycleDao";
import type { AgentChoice } from "../../terminal/sessionAgentCatalog";
import { TaskError } from "../tasks/taskErrors";
import { allowedActions } from "./reviewCycleRules";
import type { ReviewAction } from "./reviewCycleTypes";
import { reviewRetryAgentChange, type ReviewRetryBatches } from "./reviewRetryAgents";

export type ReviewRequestInput = { taskId: string; cycleId: string; revision: number; action: ReviewAction; choice?: AgentChoice; by: string; at: Date };
export type ReviewCycleRequestDeps = { cycles: Pick<ReviewCycleDao, "findLatest" | "requestAction">; batches: ReviewRetryBatches; validate: (taskId: string, choice: AgentChoice) => Promise<void> };

const RETRY_ACTION = "retry";

export async function requestReviewCycleAction(deps: ReviewCycleRequestDeps, input: ReviewRequestInput) {
  const cycle = await deps.cycles.findLatest(input.taskId);
  if (!cycle || cycle.id !== input.cycleId || cycle.revision !== input.revision) throw new TaskError("review_cycle_changed");
  if (!allowedActions(cycle.state).includes(input.action)) throw new TaskError("review_action_invalid");
  const choice = input.action === RETRY_ACTION ? input.choice : undefined;
  const agents = choice ? await reviewRetryAgentChange({ batches: deps.batches, cycle, choice }) : undefined;
  if (agents && choice) await deps.validate(input.taskId, choice);
  const updated = await deps.cycles.requestAction({ cycleId: cycle.id, revision: input.revision, action: input.action, by: input.by, at: input.at, agents });
  if (!updated) throw new TaskError("review_cycle_changed");
  return updated;
}
