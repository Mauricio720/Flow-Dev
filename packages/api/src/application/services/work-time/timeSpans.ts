export type TimeSpan = { start: number; end: number };

export function mergedSpans(spans: TimeSpan[]): TimeSpan[] {
  const merged: TimeSpan[] = [];
  for (const span of [...spans].sort((left, right) => left.start - right.start)) {
    const last = merged.at(-1);
    if (last && span.start <= last.end) last.end = Math.max(last.end, span.end);
    else merged.push({ ...span });
  }
  return merged;
}

function overlapOf(left: TimeSpan, right: TimeSpan) {
  return Math.max(0, Math.min(left.end, right.end) - Math.max(left.start, right.start));
}

export function durationWithout(spans: TimeSpan[], excluded: TimeSpan[]) {
  const waits = mergedSpans(excluded);
  return spans.reduce((total, span) => total + span.end - span.start - waits.reduce((waited, wait) => waited + overlapOf(span, wait), 0), 0);
}
