import type { RequestStage } from "../application/comprehension/comprehensionViews";
import type { ComprehensionClaim } from "../application/database/dao/comprehensionWorkerDao";

export type ComprehensionResult = "ready" | "failed" | "requeued" | "stale" | "cancelled" | "interrupted";
export type ComprehensionFacts = {
  agent?: string; model?: string; units?: number; discarded?: number; uncovered?: number;
  stage?: RequestStage; stageMs?: Partial<Record<RequestStage, number>>; reusedReading?: boolean; compositions?: number;
  modules?: Record<string, number>; discardedModules?: Record<string, number>; keptImages?: number;
};
export type ComprehensionOutcome = ComprehensionFacts & { result: ComprehensionResult; reason?: string; errorName?: string; durationMs: number };

export function logComprehensionRequest(claim: ComprehensionClaim, outcome: ComprehensionOutcome) {
  const { requestId, profile, kind } = claim;
  const { agent = null, model = null, durationMs, result, reason = null, units = null, discarded = null, uncovered = null, errorName } = outcome;
  const request = { event: "comprehension.request", requestId, profile, kind, agent, model, durationMs, result, reason, units, discarded, uncovered, errorName };
  const line = JSON.stringify({ ...request, ...stageFields(outcome) });
  if (result === "failed") console.error(line);
  else console.info(line);
}

function stageFields({ stage, stageMs = {}, reusedReading = false, compositions = 0, modules = {}, discardedModules = {}, keptImages = 0 }: ComprehensionFacts) {
  return { stage: stage ?? null, stageMs, reusedReading, compositions, modules, discardedModules, keptImages };
}

export function logComprehensionLoopError(loop: string, error: unknown) {
  console.error(JSON.stringify({ event: "comprehension.loop_error", loop, errorName: error instanceof Error ? error.name : typeof error }));
}
