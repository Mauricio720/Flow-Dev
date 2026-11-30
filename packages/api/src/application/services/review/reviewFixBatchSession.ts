import type { ReviewCycleWorkerDao } from "../../database/dao/reviewCycleWorkerDao";
import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ReviewFixBatchDao, ReviewFixBatchRow } from "../../database/dao/reviewFixBatchDao";
import type { ReviewStepOpen } from "./reviewStepOpen";
import { batchCaveatsPrompt, batchStartPrompt } from "./reviewPrompts";

type SessionInput = { cycle: ReviewCycleRecord; current: ReviewFixBatchRow; next: ReviewFixBatchRow; reportPath: string; mode: "fail" | "caveats"; at: Date; batches: ReviewFixBatchDao; cycles: Pick<ReviewCycleWorkerDao, "transition" | "sessionTurn">; open: Pick<ReviewStepOpen, "open"> };
type NextSession = { sessionId: string; revision: number; message: boolean };

export async function nextBatchSession(input: SessionInput): Promise<NextSession | null> {
  const { cycle, current, next, reportPath, mode, at, batches, cycles, open } = input;
  if (next.label === current.label && cycle.executeSessionId) return { sessionId: cycle.executeSessionId, revision: cycle.revision, message: true };
  const label = await batches.fixLabel({ cycleId: cycle.id, label: next.label });
  if (!label) return null;
  if (label.sessionId && await sessionIsActive(cycles, label.sessionId)) return reuseSession({ cycle, labelSessionId: label.sessionId, at, cycles });
  return openSession({ cycle, next, reportPath, mode, at, choice: label, cycles, open });
}

async function sessionIsActive(cycles: Pick<ReviewCycleWorkerDao, "sessionTurn">, sessionId: string) {
  const turn = await cycles.sessionTurn(sessionId);
  return turn !== null && turn.status !== "ended" && turn.status !== "launch_failed";
}

async function reuseSession(input: { cycle: ReviewCycleRecord; labelSessionId: string; at: Date; cycles: Pick<ReviewCycleWorkerDao, "transition"> }) {
  const { cycle, labelSessionId, at, cycles } = input;
  const updated = await cycles.transition({ cycleId: cycle.id, revision: cycle.revision, next: { state: "executing", stepRole: "execute", round: cycle.round, stepStartedAt: at, executeSessionId: labelSessionId } });
  return updated ? { sessionId: labelSessionId, revision: updated.revision, message: true } : null;
}

async function openSession(input: { cycle: ReviewCycleRecord; next: ReviewFixBatchRow; reportPath: string; mode: "fail" | "caveats"; at: Date; choice: { agent: string; model: string; effort: string }; cycles: Pick<ReviewCycleWorkerDao, "transition">; open: Pick<ReviewStepOpen, "open"> }) {
  const { cycle, next, reportPath, mode, at, choice, cycles, open } = input;
  const cleared = await cycles.transition({ cycleId: cycle.id, revision: cycle.revision, next: { state: "executing", stepRole: "execute", round: cycle.round, stepStartedAt: at, executeSessionId: null, attempt: cycle.attempt + 1 } });
  if (!cleared) return null;
  const prompt = mode === "caveats" ? batchCaveatsPrompt({ reportPath, batchNumber: next.number ?? 1 }) : batchStartPrompt({ reportPath, batchNumber: next.number ?? 1 });
  const sessionId = await open.open({ cycle: cleared, role: "execute", reportPath, prompt, choice: { agent: choice.agent as "claude" | "codex", model: choice.model, effort: choice.effort } });
  return sessionId ? { sessionId, revision: cleared.revision + 1, message: false } : null;
}
