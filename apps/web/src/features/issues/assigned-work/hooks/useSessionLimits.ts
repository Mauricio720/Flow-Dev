"use client";

import { useCallback, useEffect, useState } from "react";
import { usePolling } from "@/hooks/usePolling";
import type { UsageLimitsState } from "@/lib/agentAccounts/usageLimitsContract";
import { trpc } from "@/lib/trpc/client";
import { useWorkAccountsContext } from "../workAccountsContext";
import { WORK_LIMITS_REFRESH_MS } from "./useWorkAccountLimits";

async function requestSessionLimits(taskId: string, sessionId: string) {
  try {
    return await trpc.tasks.workAccounts.sessionLimits.query({ taskId, sessionId });
  } catch {
    return undefined;
  }
}

export function useSessionLimits(taskId: string, sessionId: string) {
  const enabled = useWorkAccountsContext() !== null;
  const [result, setResult] = useState<{ sessionId: string; limits: UsageLimitsState | null } | null>(null);
  const refresh = useCallback(() => requestSessionLimits(taskId, sessionId).then((limits) => { if (limits !== undefined) setResult({ sessionId, limits }); }), [taskId, sessionId]);
  useEffect(() => {
    if (enabled) void refresh();
  }, [enabled, refresh]);
  usePolling(() => void refresh(), enabled ? WORK_LIMITS_REFRESH_MS : null);
  return enabled && result?.sessionId === sessionId ? result.limits : null;
}
