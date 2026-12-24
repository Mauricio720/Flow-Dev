import type { UsageLimitsRow } from "../../usage-limits/usageLimitsDao";
import type { UsageWindow } from "../../usage-limits/usageLimitsTypes";

export const EXHAUSTED_PERCENT = 100;
export const UNKNOWN_RESET_VALIDITY_MS = 5 * 60 * 60 * 1000;

type ReadingWindows = { windows: UsageWindow[]; readAt: Date };

function readingOf(row: UsageLimitsRow | undefined): ReadingWindows | null {
  if (!row?.limits?.available || !row.readAt) return null;
  return { windows: row.limits.windows, readAt: row.readAt };
}

function windowExhausted(window: UsageWindow, readAt: Date, now: Date) {
  if (window.usedPercent < EXHAUSTED_PERCENT) return false;
  const resetsAt = window.resetsAt ? new Date(window.resetsAt).getTime() : Number.NaN;
  if (Number.isNaN(resetsAt)) return now.getTime() - readAt.getTime() < UNKNOWN_RESET_VALIDITY_MS;
  return resetsAt > now.getTime();
}

export function isExhausted(row: UsageLimitsRow | undefined, now: Date): boolean {
  const reading = readingOf(row);
  if (!reading) return false;
  return reading.windows.some((window) => windowExhausted(window, reading.readAt, now));
}

export function headroomOf(row: UsageLimitsRow | undefined): number | null {
  const reading = readingOf(row);
  if (!reading) return null;
  const highest = Math.max(0, ...reading.windows.map((window) => window.usedPercent));
  return EXHAUSTED_PERCENT - highest;
}
