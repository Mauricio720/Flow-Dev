"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { MapSearch, type ChosenItem } from "./MapSearch";
import { MapTargetConfirmation, type NewTarget } from "./MapTargetConfirmation";
import type { MapSearchResult } from "./searchMapItems";
import { MAP_LOADING, MAP_LOAD_FAILED, RETRY } from "./targetCopy";
import type { ProjectMap } from "./useProjectMap";

export type { NewTarget } from "./MapTargetConfirmation";

type Props = { projectMap: ProjectMap; chosen: ChosenItem[]; defaultIntent: string; busy?: boolean; onAdd: (target: NewTarget) => void };

function MapUnavailable({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3">
      <p className="text-sm text-state-error-ink">{MAP_LOAD_FAILED}</p>
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>{RETRY}</Button>
    </div>
  );
}

export function MapTargetPicker({ projectMap, chosen, defaultIntent, busy = false, onAdd }: Props) {
  const [picked, setPicked] = useState<MapSearchResult | null>(null);
  const [returning, setReturning] = useState(false);
  const close = () => { setPicked(null); setReturning(true); };
  if (!projectMap.map) return projectMap.failed ? <MapUnavailable onRetry={projectMap.reload} /> : <p className="text-sm text-ink-3">{MAP_LOADING}</p>;
  if (!picked) return <MapSearch map={projectMap.map} chosen={chosen} autoFocus={returning} onPick={setPicked} />;
  return <MapTargetConfirmation result={picked} defaultIntent={defaultIntent} busy={busy} onCancel={close} onConfirm={(target) => { onAdd(target); close(); }} />;
}
