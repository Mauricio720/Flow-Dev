"use client";

import { PROVIDER_LABEL } from "@/lib/agentAccounts/accountLabels";
import type { UsageLimitsState } from "@/lib/agentAccounts/usageLimitsContract";
import { spokenWindow, usageStatusNote, windowSummary } from "@/lib/agentAccounts/usageLimitsText";
import { formatFailure, formatReadAt } from "@/lib/agentAccounts/usageLimitsTime";
import type { WorkAccountProvider } from "../workAccountsContract";

type Props = { provider: WorkAccountProvider; state: UsageLimitsState };

export function WorkAccountLimitsSummary({ provider, state }: Props) {
  const now = new Date();
  const note = usageStatusNote(state);
  const failure = state.state === "read" || state.state === "pending" ? formatFailure(state, now) : null;
  const windows = state.state === "read" && state.limits.available ? state.limits.windows : [];
  return (
    <div role="group" aria-label={`Limites do ${PROVIDER_LABEL[provider]}`} className="space-y-1 text-sm text-ink-2 [overflow-wrap:anywhere]">
      {note && <p>{note}</p>}
      {windows.length > 0 && (
        <p>
          <span aria-hidden="true">{windows.map(windowSummary).join(" · ")}</span>
          <span className="sr-only">{windows.map(spokenWindow).join("; ")}</span>
        </p>
      )}
      {state.state === "read" && <p className="text-xs text-ink-3">{formatReadAt(state.readAt, now)}</p>}
      {failure && <p className="text-clarify-ink">{failure}</p>}
    </div>
  );
}
