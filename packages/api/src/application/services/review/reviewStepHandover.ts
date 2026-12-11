import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ReviewFixBatches } from "./reviewFixBatches";
import type { ReviewMessenger } from "./reviewMessenger";
import type { ReviewStepOpen } from "./reviewStepOpen";
import { batchStartPrompt, executeContinuation, executeInitialPrompt, reviewContinuation } from "./reviewPrompts";
import { WHOLE_REPORT_LABEL } from "./reviewFixChoices";

export async function continueExecution(input: { previous: ReviewCycleRecord; updated: ReviewCycleRecord; reportPath: string; reportVersionId: string; at: Date; fixes: Pick<ReviewFixBatches, "plan" | "start">; open: Pick<ReviewStepOpen, "open">; messenger: Pick<ReviewMessenger, "send"> }) {
  const { previous, updated, reportPath, reportVersionId, at, fixes, open, messenger } = input;
  const plan = await fixes.plan({ cycle: updated, round: previous.round, reportVersionId, mode: "fail" });
  const batch = plan.batches[0];
  if (batch) return void await fixes.start({ cycle: updated, batch, prompt: batchPrompt(batch.label, batch.number, updated, reportPath) });
  if (!updated.executeSessionId) return void await open.open({ cycle: updated, role: "execute", reportPath });
  const content = executeContinuation({ folder: previous.tasksFolder, reportPath, basis: previous.basis });
  await messenger.send({ cycle: updated, role: "execute", sessionId: updated.executeSessionId, content, round: previous.round, startedAt: at });
}

function batchPrompt(label: string, number: number | null, cycle: ReviewCycleRecord, reportPath: string) {
  return label === WHOLE_REPORT_LABEL ? executeInitialPrompt({ folder: cycle.tasksFolder, reportPath, basis: cycle.basis }) : batchStartPrompt({ reportPath, batchNumber: number! });
}

export async function continueReview(input: { cycle: ReviewCycleRecord; at: Date; open: Pick<ReviewStepOpen, "open">; messenger: Pick<ReviewMessenger, "send"> }) {
  const { cycle, at, open, messenger } = input;
  if (!cycle.reviewSessionId) return void await open.open({ cycle, role: "review", reportPath: "" });
  const content = reviewContinuation({ folder: cycle.tasksFolder, partial: cycle.partial, basis: cycle.basis });
  await messenger.send({ cycle, role: "review", sessionId: cycle.reviewSessionId, content, round: cycle.round, startedAt: at });
}
