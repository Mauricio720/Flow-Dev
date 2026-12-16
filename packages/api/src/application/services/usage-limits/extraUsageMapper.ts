import type { ExtraUsage } from "../../usage-limits/usageLimitsTypes";
import { finiteNumberOrNull, isRecord, isoFromUnixSeconds, stringOrNull } from "./usageRawValues";

type CodexExtra = Extract<ExtraUsage, { provider: "codex" }>;

export function mapClaudeExtraUsage(raw: unknown): ExtraUsage | null {
  if (!isRecord(raw)) return null;
  return {
    provider: "claude",
    enabled: raw.is_enabled === true,
    usedCredits: finiteNumberOrNull(raw.used_credits),
    monthlyLimit: finiteNumberOrNull(raw.monthly_limit),
    utilization: finiteNumberOrNull(raw.utilization),
    currency: stringOrNull(raw.currency),
    decimals: finiteNumberOrNull(raw.decimal_places),
  };
}

export function mapCodexExtraUsage(snapshot: unknown): ExtraUsage | null {
  if (!isRecord(snapshot)) return null;
  const credits = mapCredits(snapshot.credits);
  const spendLimit = mapSpendLimit(snapshot.individualLimit);
  return credits === null && spendLimit === null ? null : { provider: "codex", credits, spendLimit };
}

function mapCredits(raw: unknown): CodexExtra["credits"] {
  if (!isRecord(raw)) return null;
  return { hasCredits: raw.hasCredits === true, unlimited: raw.unlimited === true, balance: stringOrNull(raw.balance) };
}

function mapSpendLimit(raw: unknown): CodexExtra["spendLimit"] {
  if (!isRecord(raw)) return null;
  const limit = textOf(raw.limit);
  const used = textOf(raw.used);
  if (limit === null || used === null) return null;
  return { limit, used, resetsAt: isoFromUnixSeconds(raw.resetsAt) };
}

function textOf(value: unknown) {
  if (typeof value === "string" && value.length > 0) return value;
  return typeof value === "number" && Number.isFinite(value) ? String(value) : null;
}
