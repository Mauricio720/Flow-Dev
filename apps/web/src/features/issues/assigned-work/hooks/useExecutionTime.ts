"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePolling } from "@/hooks/usePolling";
import { fetchExecutionTime } from "../publicationClient";
import type { ExecutionTimeView } from "../publicationContract";
import type { TerminalScope } from "../terminalContract";

export const EXECUTION_TIME_REFRESH_MS = 30_000;

async function requestTime(scope: TerminalScope) {
  try {
    return (await fetchExecutionTime(scope)) ?? null;
  } catch {
    return null;
  }
}

export function useExecutionTime({ projectId, taskId }: TerminalScope, refreshKey: string | null) {
  const scope = useMemo(() => ({ projectId, taskId }), [projectId, taskId]);
  const [time, setTime] = useState<ExecutionTimeView | null>(null);
  const [failed, setFailed] = useState(false);
  const refresh = useCallback(() => requestTime(scope).then((fresh) => {
    setFailed(fresh === null);
    if (fresh) setTime(fresh);
  }), [scope]);
  useEffect(() => {
    void refresh();
  }, [refresh, refreshKey]);
  usePolling(() => void refresh(), EXECUTION_TIME_REFRESH_MS);
  return { time, failed };
}
