import type { UsageLimitsView } from "../../usage-limits/usageLimitsTypes";
import { mapCodexExtraUsage } from "./extraUsageMapper";
import { finiteNumberOrNull, isRecord, isoFromUnixSeconds, stringOrNull, unrecognizedFormat, type RawRecord } from "./usageRawValues";
import { orderWindows, toUsedPercent, windowLabelForMinutes, type WindowEntry } from "./usageWindowRules";

const PRINCIPAL_LIMIT_ID = "codex";

type Snapshot = { id: string | null; data: RawRecord; principal: boolean };

export function mapCodexRateLimits(raw: unknown): UsageLimitsView {
  if (!isRecord(raw)) throw unrecognizedFormat();
  const snapshots = snapshotsOf(raw);
  if (snapshots.length === 0) throw unrecognizedFormat();
  const entries = snapshots.flatMap(snapshotEntries);
  const main = snapshots.find((snapshot) => snapshot.principal) ?? snapshots[0]!;
  const extra = mapCodexExtraUsage(isRecord(raw.rateLimits) ? raw.rateLimits : main.data);
  return { available: true, windows: orderWindows(entries), extra };
}

function snapshotsOf(raw: RawRecord): Snapshot[] {
  const principalId = isRecord(raw.rateLimits) ? stringOrNull(raw.rateLimits.limitId) ?? PRINCIPAL_LIMIT_ID : PRINCIPAL_LIMIT_ID;
  const byId = isRecord(raw.rateLimitsByLimitId) ? Object.entries(raw.rateLimitsByLimitId).filter(([, data]) => isRecord(data)) : [];
  if (byId.length === 0) return isRecord(raw.rateLimits) ? [{ id: principalId, data: raw.rateLimits, principal: true }] : [];
  return byId.map(([id, data]) => ({ id, data: data as RawRecord, principal: id === principalId || byId.length === 1 }));
}

function snapshotEntries(snapshot: Snapshot): WindowEntry[] {
  return [snapshot.data.primary, snapshot.data.secondary].flatMap((window) => windowEntry(window, snapshot));
}

function windowEntry(raw: unknown, snapshot: Snapshot): WindowEntry[] {
  if (!isRecord(raw)) return [];
  const used = finiteNumberOrNull(raw.usedPercent);
  if (used === null) return [];
  const minutes = finiteNumberOrNull(raw.windowDurationMins);
  const duration = windowLabelForMinutes(minutes);
  const label = snapshot.principal ? duration : `${limitName(snapshot)} · ${duration}`;
  return [{ window: { label, usedPercent: toUsedPercent(used), resetsAt: isoFromUnixSeconds(raw.resetsAt), minutes }, scoped: !snapshot.principal }];
}

function limitName(snapshot: Snapshot) {
  return stringOrNull(snapshot.data.limitName) ?? snapshot.id ?? PRINCIPAL_LIMIT_ID;
}
