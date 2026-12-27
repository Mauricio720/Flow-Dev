import { WarningIcon } from "@/components/icons";
import { LIMIT_LEVEL_LABEL, usageLimitLevel, type UsageLimitLevel } from "@/lib/agentAccounts/usageLimitLevel";
import type { UsageWindow } from "@/lib/agentAccounts/usageLimitsContract";
import { formatPercent, shownPercent, spokenWindow } from "@/lib/agentAccounts/usageLimitsText";
import { formatResetsAt } from "@/lib/agentAccounts/usageLimitsTime";
import { cn } from "@/lib/utils";

const FILL: Record<UsageLimitLevel, string> = { normal: "bg-limit-normal", attention: "bg-limit-attention", critical: "bg-limit-critical" };
const PERCENT_INK: Record<UsageLimitLevel, string> = { normal: "text-ink", attention: "text-state-attention-ink", critical: "text-state-error-ink" };
const ICON_SIZE = 12;

type Props = { window: UsageWindow; now: Date; compact?: boolean };

export function UsageLimitBar({ window, now, compact = false }: Props) {
  const percent = shownPercent(window.usedPercent);
  const level = usageLimitLevel(percent);
  const levelLabel = LIMIT_LEVEL_LABEL[level];
  const reset = compact ? null : formatResetsAt(window.resetsAt, now);
  return (
    <li aria-label={spokenWindow(window)} data-level={level} className="min-w-0 text-xs leading-4 tabular-nums">
      <div aria-hidden="true">
        <div className="flex items-baseline justify-between gap-2">
          <span className="min-w-0 text-ink-2 [overflow-wrap:anywhere]">{window.label}</span>
          <div className={cn("flex shrink-0 items-center gap-1 font-semibold", PERCENT_INK[level])}>
            {levelLabel && <WarningIcon size={ICON_SIZE} />}
            {levelLabel && <span className="font-medium">{levelLabel}</span>}
            <span>{formatPercent(percent)}</span>
          </div>
        </div>
        <div data-limit-track className={cn("mt-1 overflow-hidden rounded-full bg-limit-track", compact ? "h-1.5" : "h-2")}>
          <div data-limit-fill className={cn("h-full rounded-full", FILL[level])} style={{ width: `${percent}%` }} />
        </div>
        {reset && <span className="mt-1 block text-ink-3">reinicia {reset}</span>}
      </div>
      <span className="sr-only">{spokenWindow(window)}</span>
    </li>
  );
}
