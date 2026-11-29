import type { ReviewCycleWorkerDao } from "../../database/dao/reviewCycleWorkerDao";
import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ReviewFixBatchDao, ReviewFixBatchRow } from "../../database/dao/reviewFixBatchDao";
import type { ReviewMessenger } from "./reviewMessenger";
import type { ReviewStepOpen } from "./reviewStepOpen";
import type { SessionLog } from "../terminal/sessionLog";
import { elapsedMs, logReview } from "./reviewLog";
import { fixDefaults, resolveBatchChoice } from "./reviewFixChoices";

export async function startBatch(input: { cycle: ReviewCycleRecord; batch: ReviewFixBatchRow; prompt: string; reports: Pick<ReviewCycleWorkerDao, "transition" | "sessionTurn">; batches: ReviewFixBatchDao; open: Pick<ReviewStepOpen, "open">; messenger: Pick<ReviewMessenger, "send">; log: SessionLog; now: () => Date }) {
  const { cycle, batch, prompt, reports, batches, open, messenger, log, now } = input;
  const startedAt = now();
  const labels = await batches.listLabels(cycle.id);
  const label = labels.find((item) => item.label === batch.label);
  const choice = resolveBatchChoice({ label: batch.label, fixes: choices(cycle, labels) });
  const active = label?.sessionId ? await activeSession(reports, label.sessionId) : false;
  const selectedCycle = await selectSession({ cycle, labelSessionId: active ? label?.sessionId ?? null : null, reports, at: now() });
  if (!selectedCycle) return null;
  await batches.startBatch({ cycleId: cycle.id, batchId: batch.id, sessionId: active ? label!.sessionId! : null, at: startedAt });
  const sessionId = active ? label!.sessionId! : await open.open({ cycle: selectedCycle, role: "execute", reportPath: "", prompt, choice });
  if (!sessionId) return null;
  if (active) await messenger.send({ cycle: selectedCycle, role: "execute", sessionId, content: prompt, round: batch.round, startedAt: now() });
  await batches.setLabelSession({ cycleId: cycle.id, label: batch.label, sessionId });
  await batches.startBatch({ cycleId: cycle.id, batchId: batch.id, sessionId, at: now() });
  logReview(log, "batch_started", { cycleId: cycle.id, taskId: cycle.taskId, round: batch.round, position: batch.position, number: batch.number, label: batch.label, sessionId, durationMs: elapsedMs(startedAt, now()) });
  return sessionId;
}

async function activeSession(reports: Pick<ReviewCycleWorkerDao, "sessionTurn">, sessionId: string) {
  const turn = await reports.sessionTurn(sessionId);
  return turn !== null && turn.status !== "ended" && turn.status !== "launch_failed";
}

async function selectSession(input: { cycle: ReviewCycleRecord; labelSessionId: string | null; reports: Pick<ReviewCycleWorkerDao, "transition">; at: Date }) {
  const { cycle, labelSessionId, reports, at } = input;
  if (cycle.executeSessionId === labelSessionId) return cycle;
  return reports.transition({ cycleId: cycle.id, revision: cycle.revision, next: { state: "executing", stepRole: "execute", round: cycle.round, stepStartedAt: at, executeSessionId: labelSessionId, attempt: cycle.attempt + (labelSessionId ? 0 : 1) } });
}

function choices(cycle: ReviewCycleRecord, labels: Awaited<ReturnType<ReviewFixBatchDao["listLabels"]>>) {
  return fixDefaults({ lastCycle: { executor: cycle.executor }, labels });
}
