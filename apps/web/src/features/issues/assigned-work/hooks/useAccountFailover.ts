"use client";

import { useCallback, useEffect, useState } from "react";
import { TRPC_CONFLICT } from "@/lib/projects/contract";
import { trpc } from "@/lib/trpc/client";
import { trpcCode } from "@/lib/trpc/error";
import { FAILOVER_FAILED_MESSAGE, FAILOVER_STALE_MESSAGE } from "../workAccountsCopy";
import type { AccountFailover } from "../workAccountsContract";

const failureMessage = (error: unknown) => (trpcCode(error) === TRPC_CONFLICT ? FAILOVER_STALE_MESSAGE : FAILOVER_FAILED_MESSAGE);

export type AccountFailoverState = ReturnType<typeof useAccountFailover>;

export function useAccountFailover(taskId: string) {
  const [state, setState] = useState<AccountFailover | null>(null);
  const [pending, setPending] = useState<boolean | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const read = useCallback(async () => {
    try { return (await trpc.tasks.workAccounts.getFailover.query({ taskId })) ?? null; } catch { return null; }
  }, [taskId]);
  useEffect(() => {
    void read().then(setState);
  }, [read]);
  async function change(enabled: boolean) {
    if (!state || pending !== null) return;
    setPending(enabled);
    setMessage(null);
    await trpc.tasks.workAccounts.setFailover.mutate({ taskId, enabled, version: state.version }).catch((error: unknown) => setMessage(failureMessage(error)));
    setState(await read());
    setPending(null);
  }
  return { state, enabled: pending ?? state?.enabled ?? false, saving: pending !== null, message, change };
}
