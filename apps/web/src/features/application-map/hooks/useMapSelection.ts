"use client";

import { useState } from "react";
import type { MapLoad, MapSelection } from "../mapContract";
import { findItem } from "../mapNames";

function selectionOf(initial: MapLoad | null, itemId: string | null): MapSelection {
  if (!itemId || initial?.kind !== "loaded" || !initial.view.changed) return null;
  const { entity, connection } = findItem(initial.view, itemId);
  if (entity) return { kind: "entity", id: entity.id };
  return connection ? { kind: "connection", id: connection.id } : null;
}

export function useMapSelection(initial: MapLoad | null = null, itemId: string | null = null) {
  const [selected, select] = useState<MapSelection>(() => selectionOf(initial, itemId));
  return { selected, select };
}
