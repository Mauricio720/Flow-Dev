import type { UsageWindow } from "../../usage-limits/usageLimitsTypes";

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 1440;
const FIVE_HOUR_WINDOW_MINUTES = 300;
const WEEK_WINDOW_MINUTES = 10_080;
const FIVE_HOUR_LABEL = "Janela de 5 h";
const WEEK_LABEL = "Semana";
const UNKNOWN_WINDOW_LABEL = "Janela";
const MIN_PERCENT = 0;
const MAX_PERCENT = 100;

export type WindowEntry = { window: UsageWindow; scoped: boolean };

export function windowLabelForMinutes(minutes: number | null): string {
  if (minutes === null || !Number.isInteger(minutes) || minutes <= 0) return UNKNOWN_WINDOW_LABEL;
  if (minutes === FIVE_HOUR_WINDOW_MINUTES) return FIVE_HOUR_LABEL;
  if (minutes === WEEK_WINDOW_MINUTES) return WEEK_LABEL;
  if (minutes % MINUTES_PER_DAY === 0) return daysLabel(minutes / MINUTES_PER_DAY);
  if (minutes % MINUTES_PER_HOUR === 0) return `Janela de ${minutes / MINUTES_PER_HOUR} h`;
  return `Janela de ${minutes} min`;
}

function daysLabel(days: number) {
  return days === 1 ? "1 dia" : `${days} dias`;
}

export function toUsedPercent(value: number) {
  return Math.min(MAX_PERCENT, Math.max(MIN_PERCENT, Math.floor(value)));
}

export function orderWindows(entries: WindowEntry[]): UsageWindow[] {
  const byDuration = (entry: WindowEntry) => entry.window.minutes ?? Number.POSITIVE_INFINITY;
  const ordered = entries.map((entry, index) => ({ entry, index })).sort((left, right) => compareEntries(left, right, byDuration));
  return ordered.map(({ entry }) => entry.window);
}

type Indexed = { entry: WindowEntry; index: number };

function compareEntries(left: Indexed, right: Indexed, duration: (entry: WindowEntry) => number) {
  const byMinutes = duration(left.entry) - duration(right.entry);
  if (byMinutes !== 0 && !Number.isNaN(byMinutes)) return byMinutes;
  if (left.entry.scoped !== right.entry.scoped) return left.entry.scoped ? 1 : -1;
  return left.index - right.index;
}
