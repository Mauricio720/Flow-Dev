import type { UsageWindow } from "@/lib/agentAccounts/usageLimitsContract";
import { cn } from "@/lib/utils";
import { UsageLimitBar } from "./UsageLimitBar";
import { UsageLimitLine } from "./UsageLimitLine";

export const USAGE_WINDOWS_LABEL = "Janelas de limite";
const BAR_GRID = "grid grid-cols-[repeat(auto-fit,minmax(min(9rem,100%),1fr))]";

type Props = { windows: UsageWindow[]; now: Date; compact?: boolean; lines?: boolean; className?: string };

function LineList({ windows, now }: Pick<Props, "windows" | "now">) {
  return (
    <ul aria-label={USAGE_WINDOWS_LABEL} className="space-y-1">
      {windows.map((window) => <UsageLimitLine key={window.label} window={window} now={now} />)}
    </ul>
  );
}

export function UsageLimitBars({ windows, now, compact = false, lines = false, className }: Props) {
  if (windows.length === 0) return null;
  if (lines) return <LineList windows={windows} now={now} />;
  return (
    <ul aria-label={USAGE_WINDOWS_LABEL} className={cn(BAR_GRID, compact ? "gap-x-4 gap-y-1.5" : "gap-x-6 gap-y-3", className)}>
      {windows.map((window) => <UsageLimitBar key={window.label} window={window} now={now} compact={compact} />)}
    </ul>
  );
}
