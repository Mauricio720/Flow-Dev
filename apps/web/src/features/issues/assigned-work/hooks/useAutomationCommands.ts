"use client";

import { useRef, useState } from "react";
import { cancelAutomation, pauseAutomation, resumeAutomation, startAutomation, updateAutomation } from "../automationClient";
import type { AutomationConfig, AutomationCriteria, AutomationData, AutomationOutcome } from "../automationContract";
import { automationFailure } from "../automationModel";
import type { TerminalScope } from "../terminalContract";

type Input = { scope: TerminalScope; view: AutomationData | null; read: () => Promise<void> };

export function useAutomationCommands({ scope, view, read }: Input) {
  const { busy, failure, run } = useCommandRunner(read);
  const requestKey = useRef<string | null>(null);
  const revision = view?.automation?.revision ?? 0;
  const start = async (config: AutomationConfig, criteria?: AutomationCriteria): Promise<AutomationOutcome> => {
    requestKey.current ??= crypto.randomUUID();
    const outcome = await run(() => startAutomation(scope, { requestKey: requestKey.current!, config, ...(criteria ? { criteria } : {}) }), false);
    if (outcome.kind === "done") requestKey.current = null;
    return outcome;
  };
  return {
    busy,
    failure,
    start,
    update: (config: AutomationConfig) => run(() => updateAutomation(scope, revision, config), false),
    pause: () => run(() => pauseAutomation(scope, revision), true),
    resume: () => run(() => resumeAutomation(scope, revision), true),
    cancel: () => run(() => cancelAutomation(scope, revision), true),
  };
}

function useCommandRunner(read: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const inFlight = useRef(false);
  const run = async (operation: () => Promise<unknown>, reportOnBanner: boolean): Promise<AutomationOutcome> => {
    if (inFlight.current) return { kind: "failed", message: "", field: null, type: null };
    inFlight.current = true;
    setBusy(true);
    setFailure(null);
    const outcome = await attempt(operation);
    if (outcome.kind === "failed" && reportOnBanner) setFailure(outcome.message);
    await read();
    inFlight.current = false;
    setBusy(false);
    return outcome;
  };
  return { busy, failure, run };
}

async function attempt(operation: () => Promise<unknown>): Promise<AutomationOutcome> {
  try {
    await operation();
    return { kind: "done" };
  } catch (error) {
    return automationFailure(error);
  }
}
