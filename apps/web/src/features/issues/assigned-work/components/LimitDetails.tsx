"use client";

import { UsageLimitBars } from "@/components/shared/UsageLimitBars";
import type { UsageLimitsState } from "@/lib/agentAccounts/usageLimitsContract";
import { usageLimitsParts } from "@/lib/agentAccounts/usageLimitsParts";

export function LimitDetails({ state, compact = false }: { state: UsageLimitsState | null; compact?: boolean }) {
  const now = new Date();
  const { note, windows, readAt, failure } = usageLimitsParts(state, now);
  return (
    <div className="space-y-1.5 text-xs leading-5 text-ink-2 tabular-nums [overflow-wrap:anywhere]">
      {note && <p>{note}</p>}
      <UsageLimitBars windows={windows} now={now} lines={compact} />
      {readAt && !compact && <p className="text-ink-3">{readAt}</p>}
      {failure && <p className="text-state-attention-ink">{failure}</p>}
    </div>
  );
}
