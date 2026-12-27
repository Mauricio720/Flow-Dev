import { WarningIcon } from "@/components/icons";
import { LIMIT_LEVEL_LABEL, usageLimitLevel, type UsageLimitLevel } from "@/lib/agentAccounts/usageLimitLevel";
import { formatPercent } from "@/lib/agentAccounts/usageLimitsText";
import { cn } from "@/lib/utils";

const FILL: Record<UsageLimitLevel, string> = { normal: "bg-limit-normal", attention: "bg-limit-attention", critical: "bg-limit-critical" };
const PERCENT_INK: Record<UsageLimitLevel, string> = { normal: "text-ink", attention: "text-state-attention-ink", critical: "text-state-error-ink" };
const ICON_SIZE = 12;

type Props = { percent: number; className?: string };

export function LimitPercent({ percent, className }: Props) {
  const level = usageLimitLevel(percent);
  const levelLabel = LIMIT_LEVEL_LABEL[level];
  return (
    <div className={cn("flex shrink-0 items-center gap-1 font-semibold", PERCENT_INK[level], className)}>
      {levelLabel && <WarningIcon size={ICON_SIZE} />}
      {levelLabel && <span className="font-medium">{levelLabel}</span>}
      <span>{formatPercent(percent)}</span>
    </div>
  );
}

export function LimitTrack({ percent, className }: Props) {
  return (
    <div data-limit-track className={cn("overflow-hidden rounded-full bg-limit-track", className)}>
      <div data-limit-fill className={cn("h-full rounded-full", FILL[usageLimitLevel(percent)])} style={{ width: `${percent}%` }} />
    </div>
  );
}
