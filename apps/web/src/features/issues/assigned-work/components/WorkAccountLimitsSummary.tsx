"use client";

import { PROVIDER_LABEL } from "@/lib/agentAccounts/accountLabels";
import type { UsageLimitsState } from "@/lib/agentAccounts/usageLimitsContract";
import { usageLimitsParts } from "@/lib/agentAccounts/usageLimitsParts";
import type { WorkAccountProvider } from "../workAccountsContract";
import { LimitWindowsText } from "./LimitWindowsText";

type Props = { provider: WorkAccountProvider; state: UsageLimitsState };

export function WorkAccountLimitsSummary({ provider, state }: Props) {
  const { note, windows, readAt, failure } = usageLimitsParts(state, new Date());
  return (
    <div role="group" aria-label={`Limites do ${PROVIDER_LABEL[provider]}`} className="space-y-1 text-sm text-ink-2 [overflow-wrap:anywhere]">
      {note && <p>{note}</p>}
      {windows.length > 0 && <p><LimitWindowsText windows={windows} /></p>}
      {readAt && <p className="text-xs text-ink-3">{readAt}</p>}
      {failure && <p className="text-clarify-ink">{failure}</p>}
    </div>
  );
}
