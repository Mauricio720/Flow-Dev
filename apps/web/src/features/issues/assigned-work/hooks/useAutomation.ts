"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchAutomation } from "../automationClient";
import type { AutomationData } from "../automationContract";
import { isAutomationActive, isStaleRead } from "../automationModel";
import type { TerminalScope } from "../terminalContract";
import { useAutomationCommands } from "./useAutomationCommands";

export const AUTOMATION_POLL_MS = 3_000;

export function useAutomation(scope: TerminalScope, enabled: boolean) {
  const { view, read } = useAutomationView(scope, enabled);
  const commands = useAutomationCommands({ scope, view, read });
  return { view: enabled ? view : null, refresh: read, ...commands };
}

function useAutomationView({ projectId, taskId }: TerminalScope, enabled: boolean) {
  const scope = useMemo(() => ({ projectId, taskId }), [projectId, taskId]);
  const [view, setView] = useState<AutomationData | null>(null);
  const read = useCallback(async () => {
    try {
      const next = await fetchAutomation(scope);
      if (next) setView((current) => (isStaleRead(current, next) ? current : next));
    } catch {
      setView((current) => current);
    }
  }, [scope]);
  useEffect(() => {
    if (!enabled) return;
    const load = async () => { await read(); };
    void load();
  }, [enabled, read]);
  usePoll(enabled && isAutomationActive(view?.automation), read);
  return { view, read };
}

function usePoll(polling: boolean, read: () => Promise<void>) {
  useEffect(() => {
    if (!polling) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      timer = setTimeout(async () => {
        await read();
        if (active) schedule();
      }, AUTOMATION_POLL_MS);
    };
    schedule();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [polling, read]);
}

export type AutomationControls = ReturnType<typeof useAutomation>;
