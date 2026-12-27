import type { UsageWindow } from "@/lib/agentAccounts/usageLimitsContract";
import { cn } from "@/lib/utils";
import { UsageLimitBar } from "./UsageLimitBar";

export const USAGE_WINDOWS_LABEL = "Janelas de limite";
const BAR_GRID = "grid grid-cols-[repeat(auto-fit,minmax(min(9rem,100%),1fr))]";

type Props = { windows: UsageWindow[]; now: Date; compact?: boolean; className?: string };

export function UsageLimitBars({ windows, now, compact = false, className }: Props) {
  if (windows.length === 0) return null;
  return (
    <ul aria-label={USAGE_WINDOWS_LABEL} className={cn(BAR_GRID, compact ? "gap-x-4 gap-y-1.5" : "gap-x-6 gap-y-3", className)}>
      {windows.map((window) => <UsageLimitBar key={window.label} window={window} now={now} compact={compact} />)}
    </ul>
  );
}
