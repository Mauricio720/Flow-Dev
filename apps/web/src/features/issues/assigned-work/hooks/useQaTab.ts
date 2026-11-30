"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchQa } from "../qaClient";
import type { QaGetView } from "../qaContract";
import { QA_LOAD_FAILED } from "../qaCopy";
import { qaShouldPoll } from "../qaModel";
import type { TerminalScope } from "../terminalContract";
import { useQaActions } from "./useQaActions";
import { useQaContent } from "./useQaContent";
import { useReviewPolling } from "./useReviewPolling";

export function useQaTab(scope: TerminalScope, refreshKey: string | null = null, enabled = true) {
  const { projectId, taskId } = scope;
  const scopeKey = `${projectId}:${taskId}`;
  const [loaded, setLoaded] = useState<{ key: string; view: QaGetView } | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const memoScope = useMemo(() => ({ projectId, taskId }), [projectId, taskId]);
  const read = useCallback(async () => {
    try {
      setLoaded({ key: `${memoScope.projectId}:${memoScope.taskId}`, view: await fetchQa(memoScope) });
      setFailure(null);
    } catch {
      setFailure(QA_LOAD_FAILED);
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
  useReviewPolling(enabled && (view === null || qaShouldPoll(view)), read);
  const { start, request } = useQaActions(memoScope, read);
  const content = useQaContent(memoScope, view?.cycle ?? null);
  return { view, failure, read, start, request, ...content };
}

export type QaTab = ReturnType<typeof useQaTab>;
