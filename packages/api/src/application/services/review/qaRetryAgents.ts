import type { CycleAgentChange, ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { AgentChoice } from "../../terminal/sessionAgentCatalog";
import type { ReviewAction } from "./reviewCycleTypes";

export type QaRetryChoices = { action: ReviewAction; qa?: AgentChoice; executor?: AgentChoice };

const RETRY_ACTION = "retry";

export function qaRetryAgentChange(cycle: ReviewCycleRecord, input: QaRetryChoices): CycleAgentChange | undefined {
  if (input.action !== RETRY_ACTION) return undefined;
  const reviewer = input.qa ?? cycle.reviewer;
  const executor = input.executor ?? cycle.executor;
  const clearReviewSession = !sameChoice(reviewer, cycle.reviewer);
  const clearExecuteSession = !sameChoice(executor, cycle.executor);
  if (!clearReviewSession && !clearExecuteSession) return undefined;
  return { reviewer, executor, clearReviewSession, clearExecuteSession };
}

function sameChoice(left: AgentChoice, right: AgentChoice) {
  return left.agent === right.agent && left.model === right.model && left.effort === right.effort;
}
