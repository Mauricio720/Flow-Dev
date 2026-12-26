"use client";

import { AccountLimitsStrip } from "../components/AccountLimitsStrip";
import { DETAILS_TAB_ID } from "../stageTabs";
import { useWorkAccountsContext } from "../workAccountsContext";
import type { WorkAccountProvider } from "../workAccountsContract";

export function useAccountLimitsBanner(focusTab: (id: string) => void) {
  const accounts = useWorkAccountsContext();
  if (!accounts) return null;
  const changeAccount = (provider: WorkAccountProvider) => {
    focusTab(DETAILS_TAB_ID);
    requestAnimationFrame(() => accounts.jumpTo(provider));
  };
  return <AccountLimitsStrip accounts={accounts} onChangeAccount={changeAccount} />;
}
