"use client";

import { useEffect, useState } from "react";
import { mapClient } from "@/features/application-map/mapClient";
import type { MapView } from "@/features/application-map/mapContract";

export type ProjectMap = { map: MapView | null; failed: boolean; reload: () => void };

async function readMap(projectId: string) {
  const result = await mapClient.view(projectId);
  if (!result.changed) throw new Error("map_not_returned");
  return result;
}

export function useProjectMap(projectId: string, refreshKey = ""): ProjectMap {
  const [state, setState] = useState<{ map: MapView | null; failed: boolean }>({ map: null, failed: false });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    void readMap(projectId).then(
      (map) => { if (current) setState({ map, failed: false }); },
      () => { if (current) setState((known) => ({ map: known.map, failed: true })); },
    );
    return () => { current = false; };
  }, [projectId, attempt, refreshKey]);
  return { ...state, reload: () => setAttempt((known) => known + 1) };
}
