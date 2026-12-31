"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { usePolling } from "@/hooks/usePolling";
import { mapClient } from "../mapClient";
import type { MapLoad, MapView, MapViewResult } from "../mapContract";

const ACTIVE_INTERVAL_MS = 2_000;
const IDLE_INTERVAL_MS = 10_000;

function initialMap(initial: MapLoad) {
  return initial.kind === "loaded" && initial.view.changed ? initial.view : null;
}

function applied(current: MapView | null, result: MapViewResult) {
  if (result.changed) return result;
  if (!current || current.readOnlyReason === result.readOnlyReason) return current;
  return { ...current, readOnlyReason: result.readOnlyReason };
}

function useReloadWhenFinished(requestActive: boolean, reload: () => Promise<void>) {
  const wasActive = useRef(requestActive);
  const onFinished = useEffectEvent(() => void reload());
  useEffect(() => {
    if (wasActive.current && !requestActive) onFinished();
    wasActive.current = requestActive;
  }, [requestActive]);
}

export function useMapView({ projectId, initial, requestActive }: { projectId: string; initial: MapLoad; requestActive: boolean }) {
  const [map, setMap] = useState(() => initialMap(initial));
  const [failure, setFailure] = useState(initial.kind === "failed");
  const order = useRef({ sent: 0, applied: 0 });
  async function reload() {
    const current = ++order.current.sent;
    try {
      const result = await mapClient.view(projectId, map ? { revision: map.revision, layout: map.layout } : undefined);
      if (current < order.current.applied) return;
      order.current.applied = current;
      setMap((previous) => applied(previous, result));
      setFailure(false);
    } catch {
      if (current >= order.current.applied) setFailure(true);
    }
  }
  usePolling(() => void reload(), requestActive ? ACTIVE_INTERVAL_MS : IDLE_INTERVAL_MS);
  useReloadWhenFinished(requestActive, reload);
  return { map, readOnlyReason: map?.readOnlyReason ?? null, failure, reload };
}
