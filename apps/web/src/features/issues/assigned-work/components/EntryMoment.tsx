import { formatMoment } from "@/lib/tasks/formatMoment";

export function EntryMoment({ at }: { at: string }) {
  return <time dateTime={at} className="shrink-0 font-mono text-xs tabular-nums text-ink-3" suppressHydrationWarning>{formatMoment(at)}</time>;
}
