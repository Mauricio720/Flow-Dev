import { usageLimitLevel } from "@/lib/agentAccounts/usageLimitLevel";
import type { UsageWindow } from "@/lib/agentAccounts/usageLimitsContract";
import { shownPercent, spokenWindow } from "@/lib/agentAccounts/usageLimitsText";
import { formatResetsAt } from "@/lib/agentAccounts/usageLimitsTime";
import { cn } from "@/lib/utils";
import { LimitPercent, LimitTrack } from "./UsageLimitParts";

type Props = { window: UsageWindow; now: Date; compact?: boolean };

export function UsageLimitBar({ window, now, compact = false }: Props) {
  const percent = shownPercent(window.usedPercent);
  const reset = compact ? null : formatResetsAt(window.resetsAt, now);
  return (
    <li aria-label={spokenWindow(window)} data-level={usageLimitLevel(percent)} className="min-w-0 text-xs leading-4 tabular-nums">
      <div aria-hidden="true">
        <div className="flex items-baseline justify-between gap-2">
          <span className="min-w-0 text-ink-2 [overflow-wrap:anywhere]">{window.label}</span>
          <LimitPercent percent={percent} />
        </div>
        <LimitTrack percent={percent} className={cn("mt-1", compact ? "h-1.5" : "h-2")} />
        {reset && <span className="mt-1 block text-ink-3">reinicia {reset}</span>}
      </div>
      <span className="sr-only">{spokenWindow(window)}</span>
    </li>
  );
}
