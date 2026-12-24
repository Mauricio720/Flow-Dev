import type { RegressionContentView, RegressionCycleView, RegressionGetView, RegressionRoundView } from "@/features/issues/assigned-work/regressionContract";
import { OPUS_MAX } from "./terminal";

export const REGRESSION_CYCLE_ID = "00000000-0000-4000-8000-0000000000e1";
export const REGRESSION_SESSION_ID = "00000000-0000-4000-8000-0000000000e2";
export const REGRESSION_EXECUTE_SESSION_ID = "00000000-0000-4000-8000-0000000000e3";

export function regressionRoundViewOf(number: number, patch: Partial<RegressionRoundView> = {}): RegressionRoundView {
  return { number, verdict: "caveats", reportVersionId: `00000000-0000-4000-8000-0000000000f${number}`, at: `2026-12-23T1${number}:00:00.000Z`, ...patch };
}

export function regressionCycleOf(patch: Partial<RegressionCycleView> = {}): RegressionCycleView {
  return { id: REGRESSION_CYCLE_ID, state: "reviewing", round: 1, revision: 1, failure: null, stopReason: null, pending: false, needsAnswer: false, code: "current", endedBy: null, endedAt: null, sessions: { regression: REGRESSION_SESSION_ID, execute: null }, rounds: [], ...patch };
}

export function regressionOf(cycle: RegressionCycleView | null, patch: Partial<RegressionGetView> = {}): RegressionGetView {
  return { gate: { open: true, reason: null }, defaults: { runner: OPUS_MAX, executor: OPUS_MAX }, cycle, ...patch };
}

export function regressionContentOf(patch: Partial<RegressionContentView> = {}): RegressionContentView {
  return { report: "## Resumo\n\nUma quebra da feature.", counts: { feature: 1, base: 0, unstable: 0 }, ...patch };
}
