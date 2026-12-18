"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchExecutionReview } from "../executionReviewClient";
import type { ExecutionReviewData } from "../executionReviewContract";
import { isExecutionReviewFinal } from "../executionReviewModel";
import type { TerminalScope } from "../terminalContract";
import { useReviewPolling } from "./useReviewPolling";

type Loaded = ExecutionReviewData | null | undefined;

export function useExecutionReview(scope: TerminalScope, enabled: boolean, refreshKey = "") {
  const { projectId, taskId } = scope;
  const memoScope = useMemo(() => ({ projectId, taskId }), [projectId, taskId]);
  const [view, setView] = useState<Loaded>(undefined);
  const read = useCallback(async () => {
    try {
      setView((await fetchExecutionReview(memoScope)) ?? null);
    } catch {
      setView((current) => current);
    }
  }, [memoScope]);
  useEffect(() => {
    if (!enabled) return;
    const load = async () => { await read(); };
    void load();
  }, [enabled, read, refreshKey]);
  const polling = enabled && view !== undefined && view !== null && !isExecutionReviewFinal(view.state);
  useReviewPolling(polling, read);
  return { view: enabled ? (view ?? null) : null, loaded: view !== undefined, read };
}

export type ExecutionReviewHandle = ReturnType<typeof useExecutionReview>;
