"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RouterOutputs } from "@flow-dev/api";
import { usePolling } from "@/hooks/usePolling";
import type { AccountUsageLimits } from "@/lib/agentAccounts/usageLimitsContract";
import { trpc } from "@/lib/trpc/client";

type Account = RouterOutputs["agentAccounts"]["list"][number];
export type SidebarLimitsState = { limits: AccountUsageLimits | null; accounts: Account[]; failed: boolean };

const LIMITS_REFRESH_MS = 30_000;
const EMPTY: SidebarLimitsState = { limits: null, accounts: [], failed: false };

function lacksAccount(limits: AccountUsageLimits, accounts: Account[]) {
  return limits.accounts.some((item) => !accounts.some((account) => account.id === item.accountId));
}

export function useSidebarLimits() {
  const [state, setState] = useState(EMPTY);
  const known = useRef<Account[]>([]);
  const refresh = useCallback(async () => {
    try {
      const limits = await trpc.agentAccounts.limits.query();
      if (!limits) return;
      if (lacksAccount(limits, known.current)) known.current = await trpc.agentAccounts.list.query();
      setState({ limits, accounts: known.current, failed: false });
    } catch {
      setState((current) => ({ ...current, failed: true }));
    }
  }, []);
  useEffect(() => {
    const load = async () => { await refresh(); };
    void load();
  }, [refresh]);
  usePolling(() => void refresh(), LIMITS_REFRESH_MS);
  return state;
}
