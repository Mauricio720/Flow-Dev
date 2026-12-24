"use client";

import { useCallback, useEffect, useState } from "react";
import { usePolling } from "@/hooks/usePolling";
import { trpc } from "@/lib/trpc/client";
import type { WorkAccountLimits } from "../workAccountsContract";

export const WORK_LIMITS_REFRESH_MS = 30_000;

async function requestWorkLimits(taskId: string) {
  try {
    return await trpc.tasks.workAccounts.limits.query({ taskId });
  } catch {
    return undefined;
  }
}

export function useWorkAccountLimits(taskId: string, version: number | null) {
  const key = `${taskId}:${version}`;
  const [result, setResult] = useState<{ key: string; limits: WorkAccountLimits } | null>(null);
  const refresh = useCallback(() => requestWorkLimits(taskId).then((limits) => { if (limits) setResult({ key, limits }); }), [taskId, key]);
  const enabled = version !== null;
  useEffect(() => {
    if (enabled) void refresh();
  }, [enabled, refresh]);
  usePolling(() => void refresh(), enabled ? WORK_LIMITS_REFRESH_MS : null);
  return result?.key === key ? result.limits : null;
}
