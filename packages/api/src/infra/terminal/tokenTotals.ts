import type { RuntimeTokenTotals } from "../../application/terminal/agentSessionRuntime";
import type { SessionLog } from "../../application/services/terminal/sessionLog";

type Counters = Record<string, unknown>;
const NEGATIVE_INPUT_EVENT = "token-usage-input-clamped";

function isCounters(value: unknown): value is Counters {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function countOf(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : 0;
}

export function claudeTokenTotals(result: { modelUsage?: unknown }): RuntimeTokenTotals | null {
  if (!isCounters(result.modelUsage)) return null;
  const totals: RuntimeTokenTotals = { input: 0, cacheRead: 0, cacheWrite: 0, output: 0 };
  for (const usage of Object.values(result.modelUsage)) {
    if (!isCounters(usage)) continue;
    totals.input += countOf(usage.inputTokens);
    totals.cacheRead += countOf(usage.cacheReadInputTokens);
    totals.cacheWrite += countOf(usage.cacheCreationInputTokens);
    totals.output += countOf(usage.outputTokens);
  }
  return totals;
}

export function codexTokenTotals(tokenUsage: unknown, log?: SessionLog): RuntimeTokenTotals | null {
  const total = isCounters(tokenUsage) ? tokenUsage.total : null;
  if (!isCounters(total)) return null;
  const cacheRead = countOf(total.cachedInputTokens);
  const cacheWrite = countOf(total.cacheWriteInputTokens);
  const reportedInput = countOf(total.inputTokens);
  const input = Math.max(0, reportedInput - cacheRead - cacheWrite);
  if (reportedInput < cacheRead + cacheWrite) log?.info(NEGATIVE_INPUT_EVENT, { reportedInput, cacheRead, cacheWrite });
  return { input, cacheRead, cacheWrite, output: countOf(total.outputTokens) };
}
