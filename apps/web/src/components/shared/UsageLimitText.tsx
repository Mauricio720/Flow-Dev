import { usageLimitLevel } from "@/lib/agentAccounts/usageLimitLevel";
import type { UsageWindow } from "@/lib/agentAccounts/usageLimitsContract";
import { shownPercent, spokenWindow } from "@/lib/agentAccounts/usageLimitsText";
import { LimitPercent } from "./UsageLimitParts";

export function UsageLimitText({ window }: { window: UsageWindow }) {
  const percent = shownPercent(window.usedPercent);
  return (
    <li aria-label={spokenWindow(window)} data-level={usageLimitLevel(percent)} className="tabular-nums">
      <div aria-hidden="true" className="flex items-center gap-1.5">
        <span className="text-ink-3">{window.label}</span>
        <LimitPercent percent={percent} />
      </div>
      <span className="sr-only">{spokenWindow(window)}</span>
    </li>
  );
}
