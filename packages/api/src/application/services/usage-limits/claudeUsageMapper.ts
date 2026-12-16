import type { UsageLimitsView } from "../../usage-limits/usageLimitsTypes";
import { mapClaudeExtraUsage } from "./extraUsageMapper";
import { finiteNumberOrNull, isRecord, isoFromText, stringOrNull, unrecognizedFormat, type RawRecord } from "./usageRawValues";
import { orderWindows, toUsedPercent, windowLabelForMinutes, type WindowEntry } from "./usageWindowRules";

const NO_SUBSCRIPTION_LIMITS: UsageLimitsView = { available: false, reason: "no_subscription_limits" };
const FIVE_HOUR_MINUTES = 300;
const WEEK_MINUTES = 10_080;
const SCOPED_PREFIX = "Semana · ";
const RECOGNIZED_KEYS = ["five_hour", "seven_day", "seven_day_opus", "seven_day_sonnet", "model_scoped", "extra_usage"];
const KEYED_WINDOWS = [
  { key: "five_hour", label: windowLabelForMinutes(FIVE_HOUR_MINUTES), minutes: FIVE_HOUR_MINUTES, scoped: false },
  { key: "seven_day", label: windowLabelForMinutes(WEEK_MINUTES), minutes: WEEK_MINUTES, scoped: false },
  { key: "seven_day_opus", label: `${SCOPED_PREFIX}Opus`, minutes: WEEK_MINUTES, scoped: true },
  { key: "seven_day_sonnet", label: `${SCOPED_PREFIX}Sonnet`, minutes: WEEK_MINUTES, scoped: true },
];

export function mapClaudeUsage(raw: unknown): UsageLimitsView {
  if (!isRecord(raw)) throw unrecognizedFormat();
  if (raw.rate_limits_available === false) return NO_SUBSCRIPTION_LIMITS;
  const limits = raw.rate_limits;
  if (!isRecord(limits) || !RECOGNIZED_KEYS.some((key) => key in limits)) throw unrecognizedFormat();
  return { available: true, windows: orderWindows(claudeEntries(limits)), extra: mapClaudeExtraUsage(limits.extra_usage) };
}

function claudeEntries(limits: RawRecord): WindowEntry[] {
  const keyed = KEYED_WINDOWS.flatMap((definition) => entryOf(limits[definition.key], definition));
  const scoped = Array.isArray(limits.model_scoped) ? limits.model_scoped.flatMap(scopedEntry) : [];
  const known = new Set(keyed.map((entry) => entry.window.label));
  return [...keyed, ...scoped.filter((entry) => !known.has(entry.window.label))];
}

function scopedEntry(raw: unknown): WindowEntry[] {
  const name = isRecord(raw) ? stringOrNull(raw.display_name) : null;
  if (name === null) return [];
  return entryOf(raw, { label: `${SCOPED_PREFIX}${name}`, minutes: WEEK_MINUTES, scoped: true });
}

function entryOf(raw: unknown, definition: { label: string; minutes: number; scoped: boolean }): WindowEntry[] {
  if (!isRecord(raw)) return [];
  const utilization = finiteNumberOrNull(raw.utilization);
  if (utilization === null) return [];
  const window = { label: definition.label, usedPercent: toUsedPercent(utilization), resetsAt: isoFromText(raw.resets_at), minutes: definition.minutes };
  return [{ window, scoped: definition.scoped }];
}
