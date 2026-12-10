"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchManualTest } from "../manualTestClient";
import type { ManualTestView } from "../manualTestContract";
import { manualTestShouldPoll } from "../manualTestModel";
import type { TerminalScope } from "../terminalContract";
import { useReviewPolling } from "./useReviewPolling";
import { useSettlePolling } from "./useSettlePolling";

type Loaded = { key: string; view: ManualTestView | null };

export function useManualTestView({ projectId, taskId }: TerminalScope, enabled: boolean, activityKey: string) {
  const scopeKey = `${projectId}:${taskId}`;
  const scope = useMemo(() => ({ projectId, taskId }), [projectId, taskId]);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const read = useCallback(async () => {
    try {
      setLoaded({ key: scopeKey, view: (await fetchManualTest(scope)) ?? null });
    } catch {
      return;
    }
  }, [scope, scopeKey]);
  const view = loaded?.key === scopeKey ? loaded.view : null;
  useEffect(() => {
    if (!enabled) return;
    const load = async () => { await read(); };
    void load();
  }, [enabled, read, activityKey]);
  useReviewPolling(enabled && manualTestShouldPoll(view), read);
  useSettlePolling(enabled && view === null, activityKey, read);
  return view;
}
