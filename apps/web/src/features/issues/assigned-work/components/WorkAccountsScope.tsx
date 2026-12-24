"use client";

import type { ReactNode } from "react";
import { useWorkAccountLimits } from "../hooks/useWorkAccountLimits";
import { useWorkAccounts } from "../hooks/useWorkAccounts";
import { WorkAccountsContext } from "../workAccountsContext";

type Props = { taskId: string; operate: boolean; children: ReactNode };

export function WorkAccountsScope({ taskId, operate, children }: Props) {
  const accounts = useWorkAccounts(taskId, operate);
  const limits = useWorkAccountLimits(taskId, operate && accounts.data ? accounts.data.version : null);
  return <WorkAccountsContext.Provider value={operate && accounts.data ? { ...accounts, limits } : null}>{children}</WorkAccountsContext.Provider>;
}
