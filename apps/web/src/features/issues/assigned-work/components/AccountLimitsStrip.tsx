"use client";

import { useId, useState } from "react";
import { ChevronDownIcon, ChevronUpIcon } from "@/components/icons";
import { USAGE_WINDOWS_LABEL } from "@/components/shared/UsageLimitBars";
import { UsageLimitText } from "@/components/shared/UsageLimitText";
import { Button } from "@/components/ui/button";
import type { UsageLimitsState } from "@/lib/agentAccounts/usageLimitsContract";
import { usageLimitsParts } from "@/lib/agentAccounts/usageLimitsParts";
import { LIMITS_STRIP_LABEL, LIMITS_TOGGLE_LABEL, accountInUseText, changeAccountOfText } from "../accountLimitsCopy";
import type { WorkAccountsView } from "../workAccountsContext";
import type { WorkAccountProvider } from "../workAccountsContract";
import { DEFAULT_ACCOUNT_OPTION, PROVIDERS } from "../workAccountsCopy";
import { cn } from "@/lib/utils";
import { LimitDetails } from "./LimitDetails";

type Props = { accounts: WorkAccountsView; onChangeAccount: (provider: WorkAccountProvider) => void };
type AccountProps = { account: string; state: UsageLimitsState | null };

const ACCOUNT_CARD = "min-w-0 flex-1 basis-64 space-y-1.5 rounded-lg border border-line bg-raised px-3 py-2.5";

function CompactLimits({ account, state }: AccountProps) {
  const { note, windows, failure } = usageLimitsParts(state, new Date());
  return (
    <div role="group" aria-label={account} className="flex min-w-0 flex-wrap items-center gap-x-3">
      <p className="font-medium text-ink">{account}</p>
      {note && <p>{note}</p>}
      {windows.length > 0 && <ul aria-label={USAGE_WINDOWS_LABEL} className="flex flex-wrap gap-x-3">{windows.map((window) => <UsageLimitText key={window.label} window={window} />)}</ul>}
      {failure && <p className="text-state-attention-ink">{failure}</p>}
    </div>
  );
}

function OpenLimits({ account, state, changeLabel, onChange }: AccountProps & { changeLabel: string; onChange: () => void }) {
  return (
    <div role="group" aria-label={account} className={ACCOUNT_CARD}>
      <p className="font-medium text-ink">{account}</p>
      <LimitDetails state={state} />
      <Button type="button" variant="tonal" size="sm" onClick={onChange}>{changeLabel}</Button>
    </div>
  );
}

export function AccountLimitsStrip({ accounts, onChangeAccount }: Props) {
  const [open, setOpen] = useState(false);
  const contentId = useId();
  const ToggleIcon = open ? ChevronUpIcon : ChevronDownIcon;
  const rows = PROVIDERS.map((provider) => ({ provider, account: accountInUseText(provider, accounts.choiceOf(provider)?.label ?? DEFAULT_ACCOUNT_OPTION), state: accounts.limits?.[provider] ?? null }));
  return (
    <section aria-label={LIMITS_STRIP_LABEL} className="flex items-center gap-3">
      <div id={contentId} className={cn("relative flex max-h-[40dvh] min-w-0 flex-1 flex-wrap overflow-y-auto text-xs leading-5 text-ink-2 tabular-nums [overflow-wrap:anywhere]", open ? "gap-3" : "gap-x-6 gap-y-1")}>
        {rows.map(({ provider, account, state }) => open
          ? <OpenLimits key={provider} account={account} state={state} changeLabel={changeAccountOfText(provider)} onChange={() => onChangeAccount(provider)} />
          : <CompactLimits key={provider} account={account} state={state} />)}
      </div>
      <Button type="button" variant="tonal" size="chip" className="self-start text-xs" aria-expanded={open} aria-controls={contentId} onClick={() => setOpen(!open)}>
        {LIMITS_TOGGLE_LABEL}
        <ToggleIcon aria-hidden="true" />
      </Button>
    </section>
  );
}
