import type { UsageLimitsDao } from "../../usage-limits/usageLimitsDao";
import { UsageLimitsReadError, type UsageLimitsProbe } from "../../usage-limits/usageLimitsProbe";
import type { UsageProvider } from "../../usage-limits/usageLimitsTypes";
import type { SessionLog } from "../terminal/sessionLog";
import { resolveUsageTargets, type UsageTarget, type UsageTargetDeps } from "./usageLimitsTargets";

export const USAGE_LIMITS_REFRESH_MS = 120_000;
const DEFAULT_ACCOUNT_LOG_ID = "default";
const GENERIC_FAILURE = "Não foi possível ler os limites";

export type UsageLimitsRefresherDeps = UsageTargetDeps & { limits: UsageLimitsDao; probes: Record<UsageProvider, UsageLimitsProbe>; now: () => Date; log?: SessionLog };

export class UsageLimitsRefresher {
  private running = false;

  constructor(private readonly deps: UsageLimitsRefresherDeps) {}

  async run(): Promise<void> {
    if (this.running) return this.deps.log?.info("usage-limits-cycle", { count: 0, ms: 0, skipped: true });
    this.running = true;
    const startedAt = this.deps.now().getTime();
    let count = 0;
    try {
      const targets = await resolveUsageTargets(this.deps);
      for (const target of targets) { await this.readTarget(target); count += 1; }
    } catch (error) {
      this.deps.log?.error("usage-limits-cycle-failed", { reason: failureMessage(error) });
    } finally {
      this.running = false;
      this.deps.log?.info("usage-limits-cycle", { count, ms: this.deps.now().getTime() - startedAt, skipped: false });
    }
  }

  private async readTarget(target: UsageTarget) {
    const startedAt = this.deps.now().getTime();
    const base = { hostId: this.deps.hostId, provider: target.provider, accountId: target.accountId };
    try {
      const limits = await this.deps.probes[target.provider].read({ provider: target.provider, home: target.home });
      await this.deps.limits.saveRead({ ...base, limits, at: this.deps.now() });
      this.logResult(target, { ok: true, ms: this.deps.now().getTime() - startedAt });
    } catch (error) {
      const failure = failureMessage(error);
      await this.deps.limits.saveFailure({ ...base, failure, at: this.deps.now() }).catch(() => undefined);
      this.logResult(target, { ok: false, ms: this.deps.now().getTime() - startedAt, reason: failure });
    }
  }

  private logResult(target: UsageTarget, result: { ok: boolean; ms: number; reason?: string }) {
    this.deps.log?.info("usage-limits", { accountId: target.accountId ?? DEFAULT_ACCOUNT_LOG_ID, provider: target.provider, ...result });
  }
}

function failureMessage(error: unknown) {
  return error instanceof UsageLimitsReadError ? error.message : GENERIC_FAILURE;
}
