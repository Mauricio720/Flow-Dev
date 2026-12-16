import type { UsageLimitsRow } from "../../usage-limits/usageLimitsDao";
import type { UsageLimitsState } from "../../usage-limits/usageLimitsTypes";

const NEEDS_LOGIN: UsageLimitsState = { state: "needs_login" };
const NOT_INSTALLED: UsageLimitsState = { state: "not_installed" };

export function needsLoginState(): UsageLimitsState {
  return NEEDS_LOGIN;
}

export function notInstalledState(): UsageLimitsState {
  return NOT_INSTALLED;
}

export function stateOfRow(row: UsageLimitsRow | undefined): UsageLimitsState {
  const failedAt = row?.failedAt?.toISOString() ?? null;
  const failure = row?.failure ?? null;
  if (!row?.limits || !row.readAt) return { state: "pending", failedAt, failure };
  return { state: "read", limits: row.limits, readAt: row.readAt.toISOString(), failedAt, failure };
}
