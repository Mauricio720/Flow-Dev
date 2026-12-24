"use client";

import { useState } from "react";
import { AccountLimitsStrip } from "../components/AccountLimitsStrip";
import type { StageFocus } from "../components/StageTabs";
import { DETAILS_TAB_ID } from "../stageTabs";
import { useWorkAccountsContext } from "../workAccountsContext";
import type { WorkAccountProvider } from "../workAccountsContract";

export function useAccountLimitsBanner() {
  const accounts = useWorkAccountsContext();
  const [focus, setFocus] = useState<StageFocus | null>(null);
  if (!accounts) return { banner: null, focus };
  const changeAccount = (provider: WorkAccountProvider) => {
    setFocus((previous) => ({ id: DETAILS_TAB_ID, nonce: (previous?.nonce ?? 0) + 1 }));
    requestAnimationFrame(() => accounts.jumpTo(provider));
  };
  return { banner: <AccountLimitsStrip accounts={accounts} onChangeAccount={changeAccount} />, focus };
}
