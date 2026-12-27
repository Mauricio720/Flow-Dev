import { usageLimitLevel } from "@/lib/agentAccounts/usageLimitLevel";
import type { UsageWindow } from "@/lib/agentAccounts/usageLimitsContract";
import { shownPercent, spokenWindow } from "@/lib/agentAccounts/usageLimitsText";
import { formatResetsAt } from "@/lib/agentAccounts/usageLimitsTime";
import { LimitPercent, LimitTrack } from "./UsageLimitParts";

type Props = { window: UsageWindow; now: Date };

export function UsageLimitLine({ window, now }: Props) {
  const percent = shownPercent(window.usedPercent);
  const reset = formatResetsAt(window.resetsAt, now);
  return (
    <li aria-label={spokenWindow(window)} data-level={usageLimitLevel(percent)} className="text-xs leading-4 tabular-nums">
      <div aria-hidden="true" className="flex flex-wrap items-center gap-x-2">
        <span className="w-24 shrink-0 text-ink-2 [overflow-wrap:anywhere]">{window.label}</span>
        <LimitTrack percent={percent} className="h-1.5 min-w-16 flex-1" />
        <LimitPercent percent={percent} className="min-w-9 justify-end" />
        {reset && <span className="w-44 shrink-0 text-ink-3">reinicia {reset}</span>}
      </div>
      <span className="sr-only">{spokenWindow(window)}</span>
    </li>
  );
}
