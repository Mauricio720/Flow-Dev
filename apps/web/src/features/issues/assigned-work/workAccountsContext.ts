"use client";

import { createContext, useContext } from "react";
import type { WorkAccountsState } from "./hooks/useWorkAccounts";
import type { WorkAccountLimits } from "./workAccountsContract";

export type WorkAccountsView = WorkAccountsState & { limits: WorkAccountLimits | null };

export const WorkAccountsContext = createContext<WorkAccountsView | null>(null);

export function useWorkAccountsContext() {
  return useContext(WorkAccountsContext);
}
