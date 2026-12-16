import type { SessionTokenDao, StoredSessionTokens } from "../../database/dao/sessionTokenDao";
import type { RuntimeTokenTotals } from "../../terminal/agentSessionRuntime";
import { errorFields, type SessionLog } from "./sessionLog";

export type TokenUsageRecorder = (totals: RuntimeTokenTotals) => Promise<void>;
type RunState = { started: boolean; base: RuntimeTokenTotals | null };
export type SessionTokenUsageDeps = { tokens: SessionTokenDao; now: () => Date; log: SessionLog };

export function tokenTotalOf(totals: RuntimeTokenTotals) {
  return totals.input + totals.cacheRead + totals.cacheWrite + totals.output;
}

function withBase(base: RuntimeTokenTotals | null, totals: RuntimeTokenTotals): RuntimeTokenTotals {
  if (!base) return totals;
  return { input: base.input + totals.input, cacheRead: base.cacheRead + totals.cacheRead, cacheWrite: base.cacheWrite + totals.cacheWrite, output: base.output + totals.output };
}

function baseOf(stored: StoredSessionTokens, firstTotals: RuntimeTokenTotals) {
  if (!stored.shown) return null;
  return tokenTotalOf(firstTotals) < tokenTotalOf(stored.shown) ? stored.shown : null;
}

export class SessionTokenUsage {
  constructor(private readonly deps: SessionTokenUsageDeps) {}

  recorderFor(sessionId: string): TokenUsageRecorder {
    const run: RunState = { started: false, base: null };
    return async (totals) => {
      try { await this.record({ sessionId, run, totals }); }
      catch (error) { this.deps.log.error("token-usage-save-failed", { sessionId, ...errorFields(error) }); }
    };
  }

  private async record(input: { sessionId: string; run: RunState; totals: RuntimeTokenTotals }) {
    const { sessionId, run, totals } = input;
    if (!run.started) run.base = baseOf(await this.deps.tokens.read(sessionId), totals);
    run.started = true;
    await this.deps.tokens.save({ sessionId, shown: withBase(run.base, totals), base: run.base, at: this.deps.now() });
  }
}
