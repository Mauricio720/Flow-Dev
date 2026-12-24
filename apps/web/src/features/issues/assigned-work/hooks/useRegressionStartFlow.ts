"use client";

import { useState } from "react";
import type { RegressionAgents, RegressionStartChoices, RegressionStartOutcome } from "./useRegressionActions";

export function useRegressionStartFlow(onStart: (input: RegressionStartChoices) => Promise<RegressionStartOutcome>, choices: RegressionAgents) {
  const [openSessions, setOpenSessions] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const submit = async (confirmOpenSessions: boolean) => {
    setBusy(true);
    setFailure(null);
    setOpenSessions(null);
    const outcome = await onStart({ ...choices, confirmOpenSessions });
    setBusy(false);
    if (outcome.kind === "sessions_open") setOpenSessions(outcome.count);
    if (outcome.kind === "failed") setFailure(outcome.message);
  };
  return { openSessions, busy, failure, start: () => submit(false), confirm: () => submit(true), cancel: () => setOpenSessions(null) };
}
