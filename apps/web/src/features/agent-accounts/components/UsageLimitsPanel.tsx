"use client";

import { UsageLimitBars } from "@/components/shared/UsageLimitBars";
import type { ReadUsageLimits, UsageLimitsState } from "@/lib/agentAccounts/usageLimitsContract";
import { usageLimitsParts } from "@/lib/agentAccounts/usageLimitsParts";
import { extraUsageLines } from "../usageLimitsCopy";

function ExtraUsageLines({ state }: { state: ReadUsageLimits }) {
  if (!state.limits.available) return null;
  return extraUsageLines(state.limits.extra).map((line) => <p key={line}>{line}</p>);
}

export function UsageLimitsPanel({ state }: { state: UsageLimitsState }) {
  const now = new Date();
  const { note, windows, readAt, failure } = usageLimitsParts(state, now);
  return (
    <div className="space-y-2 text-sm text-ink-2 [overflow-wrap:anywhere]">
      {note && <p>{note}</p>}
      <UsageLimitBars windows={windows} now={now} />
      {state.state === "read" && <ExtraUsageLines state={state} />}
      {readAt && <p className="text-xs text-ink-3">{readAt}</p>}
      {failure && <p className="text-state-attention-ink">{failure}</p>}
    </div>
  );
}
