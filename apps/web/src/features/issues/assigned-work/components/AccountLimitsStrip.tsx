"use client";

import { useId, useState } from "react";
import { UsageLimitBars } from "@/components/shared/UsageLimitBars";
import { Button } from "@/components/ui/button";
import type { UsageLimitsState } from "@/lib/agentAccounts/usageLimitsContract";
import { usageLimitsParts } from "@/lib/agentAccounts/usageLimitsParts";
import { LIMITS_STRIP_LABEL, LIMITS_TOGGLE_LABEL, accountInUseText, changeAccountOfText } from "../accountLimitsCopy";
import type { WorkAccountsView } from "../workAccountsContext";
import type { WorkAccountProvider } from "../workAccountsContract";
import { DEFAULT_ACCOUNT_OPTION, PROVIDERS } from "../workAccountsCopy";
import { LimitDetails } from "./LimitDetails";

type Props = { accounts: WorkAccountsView; onChangeAccount: (provider: WorkAccountProvider) => void };
type AccountProps = { account: string; state: UsageLimitsState | null };

function CompactLimits({ account, state }: AccountProps) {
  const now = new Date();
  const { note, windows, failure } = usageLimitsParts(state, now);
  return (
    <div role="group" aria-label={account} className="min-w-0 flex-1 basis-64">
      <p className="font-medium text-ink">{account}</p>
      {note && <p>{note}</p>}
      <UsageLimitBars windows={windows} now={now} compact />
      {failure && <p className="text-state-attention-ink">{failure}</p>}
    </div>
  );
}

function OpenLimits({ account, state, changeLabel, onChange }: AccountProps & { changeLabel: string; onChange: () => void }) {
  return (
    <div role="group" aria-label={account} className="min-w-0 flex-1 basis-64 space-y-1.5">
      <p className="font-medium text-ink">{account}</p>
      <LimitDetails state={state} />
      <Button type="button" variant="outline" size="sm" onClick={onChange}>{changeLabel}</Button>
    </div>
  );
}

export function AccountLimitsStrip({ accounts, onChangeAccount }: Props) {
  const [open, setOpen] = useState(false);
  const contentId = useId();
  const rows = PROVIDERS.map((provider) => ({ provider, account: accountInUseText(provider, accounts.choiceOf(provider)?.label ?? DEFAULT_ACCOUNT_OPTION), state: accounts.limits?.[provider] ?? null }));
  return (
    <section aria-label={LIMITS_STRIP_LABEL} className="flex items-start gap-2 rounded-xl border border-line bg-surface py-1 pr-1 pl-3">
      <div id={contentId} className="flex max-h-[40dvh] min-w-0 flex-1 flex-wrap gap-x-8 gap-y-2 overflow-y-auto py-1.5 text-xs leading-5 text-ink-2 tabular-nums [overflow-wrap:anywhere]">
        {rows.map(({ provider, account, state }) => open
          ? <OpenLimits key={provider} account={account} state={state} changeLabel={changeAccountOfText(provider)} onChange={() => onChangeAccount(provider)} />
          : <CompactLimits key={provider} account={account} state={state} />)}
      </div>
      <Button type="button" variant="ghost" size="sm" aria-expanded={open} aria-controls={contentId} onClick={() => setOpen(!open)}>{LIMITS_TOGGLE_LABEL}</Button>
    </section>
  );
}
