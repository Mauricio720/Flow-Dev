"use client";

import { createContext, useContext } from "react";
import type { ExecutionSession } from "./executionContract";

export type SessionDialogControl = {
  sessions: ExecutionSession[];
  reader: boolean;
  show: (sessionId: string, returnTo?: HTMLElement | null) => void;
};

export const SessionDialogContext = createContext<SessionDialogControl | null>(null);

export function useSessionDialog() {
  return useContext(SessionDialogContext);
}
