"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchRegression } from "../regressionClient";
import type { RegressionGetView } from "../regressionContract";
import { REGRESSION_LOAD_FAILED } from "../regressionCopy";
import { regressionShouldPoll } from "../regressionModel";
import type { TerminalScope } from "../terminalContract";
import { useReadOnReturn } from "./useReadOnReturn";
import { useRegressionActions } from "./useRegressionActions";
import { useRegressionContent } from "./useRegressionContent";
import { useReviewPolling } from "./useReviewPolling";

export function useRegressionTab(scope: TerminalScope, refreshKey: string, enabled: boolean) {
  const { projectId, taskId } = scope;
  const scopeKey = `${projectId}:${taskId}`;
  const [loaded, setLoaded] = useState<{ key: string; view: RegressionGetView } | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const memoScope = useMemo(() => ({ projectId, taskId }), [projectId, taskId]);
  const read = useCallback(async () => {
    try {
      setLoaded({ key: `${memoScope.projectId}:${memoScope.taskId}`, view: await fetchRegression(memoScope) });
      setFailure(null);
    } catch {
      setFailure(REGRESSION_LOAD_FAILED);
    }
  }, [memoScope]);
  const view = loaded?.key === scopeKey ? loaded.view : null;
  const lastRefreshKey = useRef(refreshKey);
  useEffect(() => {
    if (lastRefreshKey.current === refreshKey) return;
    lastRefreshKey.current = refreshKey;
    if (!enabled) return;
    const reload = async () => { await read(); };
    void reload();
  }, [enabled, read, refreshKey]);
  useReviewPolling(enabled && (view === null || regressionShouldPoll(view)), read);
  useReadOnReturn(enabled, read);
  const { start, request } = useRegressionActions(memoScope, read);
  const content = useRegressionContent(memoScope, view?.cycle ?? null);
  return { view, failure, read, start, request, ...content };
}

export type RegressionTab = ReturnType<typeof useRegressionTab>;
