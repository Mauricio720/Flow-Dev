"use client";

import { useCallback, useEffect, useState } from "react";
import { usePolling } from "@/hooks/usePolling";
import type { AccountUsageLimits } from "@/lib/agentAccounts/usageLimitsContract";
import { requestLimits } from "../agentAccountsClient";

export const USAGE_LIMITS_REFRESH_MS = 30_000;

export function useUsageLimits(revision: string) {
  const [limits, setLimits] = useState<AccountUsageLimits | null>(null);
  const refresh = useCallback(() => requestLimits().then((fresh) => { if (fresh) setLimits(fresh); }), []);
  useEffect(() => {
    void refresh();
  }, [refresh, revision]);
  usePolling(() => void refresh(), USAGE_LIMITS_REFRESH_MS);
  return limits;
}
