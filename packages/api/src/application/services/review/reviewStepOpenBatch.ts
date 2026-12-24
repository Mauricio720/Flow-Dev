import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ReviewFixBatchDao } from "../../database/dao/reviewFixBatchDao";
import type { ReviewStepOpen } from "./reviewStepOpen";
import { batchCaveatsPrompt, batchStartPrompt } from "./reviewPrompts";
import { fixDefaults, resolveBatchChoice } from "./reviewFixChoices";
import type { ReviewCycleWorkerDao } from "../../database/dao/reviewCycleWorkerDao";

export async function openMissingBatch(input: { cycle: ReviewCycleRecord; batch: NonNullable<Awaited<ReturnType<ReviewFixBatchDao["runningBatch"]>>>; reportPath: string; verdict: Awaited<ReturnType<ReviewCycleWorkerDao["roundVerdict"]>>; batches: Pick<ReviewFixBatchDao, "listLabels" | "replaceRunningBatchSession" | "setLabelSession">; open: Pick<ReviewStepOpen, "open">; now: () => Date }) {
  const { cycle, batch, reportPath, verdict, batches } = input;
  const labels = await batches.listLabels(cycle.id);
  const fixes = fixDefaults({ lastCycle: { executor: cycle.executor }, labels });
  const prompt = verdict === "caveats" ? batchCaveatsPrompt({ reportPath, batchNumber: batch.number ?? 1 }) : batchStartPrompt({ reportPath, batchNumber: batch.number ?? 1 });
  const sessionId = await input.open.open({ cycle, role: "execute", reportPath, prompt, choice: resolveBatchChoice({ label: batch.label, fixes }) });
  if (!sessionId) return null;
  await batches.replaceRunningBatchSession({ cycleId: cycle.id, batchId: batch.id, sessionId, at: input.now() });
  await batches.setLabelSession({ cycleId: cycle.id, label: batch.label, sessionId });
  return sessionId;
}
