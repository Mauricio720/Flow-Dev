import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ReviewFixBatchDao, ReviewFixBatchRow } from "../../database/dao/reviewFixBatchDao";
import type { ReviewMessenger } from "./reviewMessenger";
import type { ReviewStepOpen } from "./reviewStepOpen";
import type { ReviewVerdict } from "./reviewCycleTypes";
import { retryPrompt } from "./reviewRetryPrompt";
import { batchCaveatsPrompt, batchStartPrompt } from "./reviewPrompts";

export async function retryBatch(input: { cycle: ReviewCycleRecord; batch: ReviewFixBatchRow; reportPath: string; verdict: ReviewVerdict | null; sessionId: string | null; replace: boolean; at: Date; batches: ReviewFixBatchDao; open: Pick<ReviewStepOpen, "open">; messenger: Pick<ReviewMessenger, "send"> }) {
  const { cycle, batch, reportPath, verdict, sessionId, replace, at, batches, open, messenger } = input;
  const label = await batches.fixLabel({ cycleId: cycle.id, label: batch.label });
  const prompt = retryPrompt({ cycle, role: "execute", reportPath, verdict, ...(batch.number === null ? {} : { batch: { number: batch.number, label: batch.label } }) });
  const openingPrompt = verdict === "caveats" ? batchCaveatsPrompt({ reportPath, batchNumber: batch.number ?? 1 }) : batchStartPrompt({ reportPath, batchNumber: batch.number ?? 1 });
  if (replace && label) return replaceBatchSession({ cycle, batch, reportPath, prompt: openingPrompt, label, at, batches, open });
  if (sessionId) await messenger.send({ cycle, role: "execute", sessionId, content: prompt, round: cycle.round, startedAt: at });
}

async function replaceBatchSession(input: { cycle: ReviewCycleRecord; batch: ReviewFixBatchRow; reportPath: string; prompt: string; label: NonNullable<Awaited<ReturnType<ReviewFixBatchDao["fixLabel"]>>>; at: Date; batches: ReviewFixBatchDao; open: Pick<ReviewStepOpen, "open"> }) {
  const { cycle, batch, reportPath, prompt, label, at, batches, open } = input;
  const sessionId = await open.open({ cycle, role: "execute", reportPath, prompt, choice: { agent: label.agent, model: label.model, effort: label.effort } });
  if (!sessionId) return;
  await batches.setLabelSession({ cycleId: cycle.id, label: batch.label, sessionId });
  await batches.replaceRunningBatchSession({ cycleId: cycle.id, batchId: batch.id, sessionId, at });
}
