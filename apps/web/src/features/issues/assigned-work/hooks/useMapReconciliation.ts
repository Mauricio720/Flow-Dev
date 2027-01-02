"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchMapReconciliation, type MapReconciliationView } from "../mapReconciliationClient";
import type { TerminalScope } from "../terminalContract";
import { useMapDecision } from "./useMapDecision";
import { usePublicationPolling } from "./usePublicationPolling";

type Options = { onSettled: () => Promise<void> };
type Read = { data: MapReconciliationView | null; failed: boolean };

function useMapRead(scope: TerminalScope, onSettled: Options["onSettled"]) {
  const [read, setRead] = useState<Read>({ data: null, failed: false });
  const known = useRef<string | null>(null);
  const reload = useCallback(async () => {
    try {
      const data = await fetchMapReconciliation(scope);
      setRead({ data, failed: false });
      const key = `${data.situation.state}:${data.situation.pendingTargets}`;
      if (data.situation.state !== "not_required" && known.current !== key) await onSettled();
      known.current = key;
      return data;
    } catch {
      setRead((previous) => ({ data: previous.data, failed: true }));
      return null;
    }
  }, [scope, onSettled]);
  useEffect(() => {
    const load = async () => { await reload(); };
    void load();
  }, [reload]);
  return { ...read, reload };
}

export function useMapReconciliation({ projectId, taskId }: TerminalScope, { onSettled }: Options) {
  const scope = useMemo(() => ({ projectId, taskId }), [projectId, taskId]);
  const read = useMapRead(scope, onSettled);
  const preparing = read.data?.situation.state === "preparing" || Boolean(read.data?.targets.some((target) => target.preparing));
  const { reload } = read;
  const poll = useCallback(async () => { await reload(); }, [reload]);
  usePublicationPolling(preparing, poll);
  return { ...read, ...useMapDecision(scope, read.reload) };
}

export type MapReconciliationState = ReturnType<typeof useMapReconciliation>;
