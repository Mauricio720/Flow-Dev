import type { CycleAgentChange, ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ReviewFixBatchDao } from "../../database/dao/reviewFixBatchDao";
import type { AgentChoice } from "../../terminal/sessionAgentCatalog";
import { WHOLE_REPORT_LABEL } from "./reviewFixChoices";

export type ReviewRetryBatches = Pick<ReviewFixBatchDao, "runningBatch" | "fixLabel">;

const EXECUTE_ROLE = "execute";

export async function reviewRetryAgentChange(input: { batches: ReviewRetryBatches; cycle: ReviewCycleRecord; choice: AgentChoice }): Promise<CycleAgentChange | undefined> {
  const { batches, cycle, choice } = input;
  if (cycle.stepRole !== EXECUTE_ROLE) return reviewerChange(cycle, choice);
  const batch = await batches.runningBatch(cycle.id);
  if (!batch) return sameChoice(choice, cycle.executor) ? undefined : { reviewer: cycle.reviewer, executor: choice, clearReviewSession: false, clearExecuteSession: true };
  const current = (await batches.fixLabel({ cycleId: cycle.id, label: batch.label })) ?? cycle.executor;
  if (sameChoice(choice, current)) return undefined;
  const wholeReport = batch.label === WHOLE_REPORT_LABEL;
  return { reviewer: cycle.reviewer, executor: wholeReport ? choice : cycle.executor, clearReviewSession: false, clearExecuteSession: true, fixLabel: { label: batch.label, choice, chosen: !wholeReport } };
}

function reviewerChange(cycle: ReviewCycleRecord, choice: AgentChoice): CycleAgentChange | undefined {
  if (sameChoice(choice, cycle.reviewer)) return undefined;
  return { reviewer: choice, executor: cycle.executor, clearReviewSession: true, clearExecuteSession: false };
}

function sameChoice(left: AgentChoice, right: AgentChoice) {
  return left.agent === right.agent && left.model === right.model && left.effort === right.effort;
}
