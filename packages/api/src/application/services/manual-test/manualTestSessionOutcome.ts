import type { ReviewSessionTurn } from "../../database/dao/reviewCycleWorkerDao";
import { parseManualTestReport } from "./manualTestReport";

const SESSION_INTERRUPTED_REASON = "A sessão foi interrompida ou encerrada antes de terminar a etapa.";
const LAUNCH_FAILED_REASON = "Não foi possível abrir a sessão de teste manual.";

export type ManualTestSessionOutcome = { state: "ready"; content: string; prepare: { url: string | null; steps: string[] } | null; reason: null } | { state: "failed"; content: null; prepare: null; reason: string };

export function manualTestSessionOutcome(input: { turn: ReviewSessionTurn; report: string | null; startedAt: Date }): ManualTestSessionOutcome | null {
  if (input.turn.status === "asking" || input.turn.pending) return null;
  if (input.turn.status === "launch_failed") return failed(input.turn.launchError ?? LAUNCH_FAILED_REASON);
  if (input.turn.status === "interrupted") return failed(interruptionReason(input.turn, input.startedAt));
  if (input.turn.status === "waiting" && !input.turn.lastTurnEndedAt) return null;
  if (input.turn.status !== "waiting" && input.turn.status !== "ended") return null;
  const parsed = parseManualTestReport(input.report, Buffer.byteLength(input.report ?? "", "utf8"));
  return parsed.ok ? { state: "ready", content: parsed.content, prepare: parsed.prepare, reason: null } : failed(parsed.reason);
}

function interruptionReason(turn: ReviewSessionTurn, startedAt: Date) {
  const limit = turn.usageLimitNote;
  return limit && limit.at > startedAt ? limit.content : SESSION_INTERRUPTED_REASON;
}

function failed(reason: string): ManualTestSessionOutcome {
  return { state: "failed", content: null, prepare: null, reason };
}
