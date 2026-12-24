import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { usePolling } from "@/hooks/usePolling";
import { comprehensionClient } from "../comprehensionClient";
import { actionFailure, hasActiveRequest, type ActionFailure, type ComprehensionView, type SourceRef } from "../comprehensionModel";

const POLL_MS = 3_000;

type Loaded = { key: string; view: ComprehensionView | null; failure: ActionFailure | null };

export function useComprehensionView({ projectId, sourceType, ref }: SourceRef, initial: ComprehensionView | null) {
  const key = JSON.stringify([projectId, sourceType, ref]);
  const [loaded, setLoaded] = useState<Loaded>({ key, view: initial, failure: null });
  const latest = useRef(key);
  const current = loaded.key === key ? loaded : { key, view: null, failure: null };
  const reload = useCallback(async () => {
    try {
      const view = await comprehensionClient.view({ projectId, sourceType, ref });
      if (latest.current === key) setLoaded({ key, view, failure: null });
    } catch (error) {
      if (latest.current === key) setLoaded((previous) => ({ key, view: previous.key === key ? previous.view : null, failure: actionFailure(error) }));
    }
  }, [key, projectId, sourceType, ref]);
  const loadWhenEmpty = useEffectEvent(() => { if (!current.view) void reload(); });
  useEffect(() => {
    latest.current = key;
    loadWhenEmpty();
  }, [key]);
  usePolling(() => void reload(), current.view && hasActiveRequest(current.view) ? POLL_MS : null);
  return { view: current.view, failure: current.failure, reload };
}
