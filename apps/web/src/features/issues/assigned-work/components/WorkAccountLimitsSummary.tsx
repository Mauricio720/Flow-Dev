"use client";

import { UsageLimitBars } from "@/components/shared/UsageLimitBars";
import { PROVIDER_LABEL } from "@/lib/agentAccounts/accountLabels";
import type { UsageLimitsState } from "@/lib/agentAccounts/usageLimitsContract";
import { usageLimitsParts } from "@/lib/agentAccounts/usageLimitsParts";
import type { WorkAccountProvider } from "../workAccountsContract";

type Props = { provider: WorkAccountProvider; state: UsageLimitsState };

export function WorkAccountLimitsSummary({ provider, state }: Props) {
  const now = new Date();
  const { note, windows, readAt, failure } = usageLimitsParts(state, now);
  return (
    <div role="group" aria-label={`Limites do ${PROVIDER_LABEL[provider]}`} className="space-y-2 text-sm text-ink-2 [overflow-wrap:anywhere]">
      {note && <p>{note}</p>}
      <UsageLimitBars windows={windows} now={now} />
      {readAt && <p className="text-xs text-ink-3">{readAt}</p>}
      {failure && <p className="text-state-attention-ink">{failure}</p>}
    </div>
  );
}
