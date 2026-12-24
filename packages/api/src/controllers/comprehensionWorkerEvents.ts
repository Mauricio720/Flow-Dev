import type { ComprehensionClaim } from "../application/database/dao/comprehensionWorkerDao";

export type ComprehensionResult = "ready" | "failed" | "requeued" | "stale" | "cancelled" | "interrupted";
export type ComprehensionFacts = { agent?: string; model?: string; units?: number; discarded?: number; uncovered?: number };
export type ComprehensionOutcome = ComprehensionFacts & { result: ComprehensionResult; reason?: string; errorName?: string; durationMs: number };

export function logComprehensionRequest(claim: ComprehensionClaim, outcome: ComprehensionOutcome) {
  const { requestId, profile, kind } = claim;
  const { agent = null, model = null, durationMs, result, reason = null, units = null, discarded = null, uncovered = null, errorName } = outcome;
  const line = JSON.stringify({ event: "comprehension.request", requestId, profile, kind, agent, model, durationMs, result, reason, units, discarded, uncovered, errorName });
  if (result === "failed") console.error(line);
  else console.info(line);
}

export function logComprehensionLoopError(loop: string, error: unknown) {
  console.error(JSON.stringify({ event: "comprehension.loop_error", loop, errorName: error instanceof Error ? error.name : typeof error }));
}
