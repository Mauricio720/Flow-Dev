"use client";

import { useMemo, useRef, useState } from "react";
import type { NodeChangeset } from "@xyflow/react";
import { activeOverrides } from "../figureOverrides";
import type { FigureNode } from "../flowAdapter";
import type { MapMove, MapView } from "../mapContract";
import { useFigureSaving } from "./useFigureSaving";

function moveOf(id: string, position: { x: number; y: number }): MapMove {
  return { entityId: id, x: Math.round(position.x), y: Math.round(position.y) };
}

export function useFigureMoves(projectId: string, map: MapView | null) {
  const saving = useFigureSaving(projectId);
  const [held, setHeld] = useState(false);
  const dragging = useRef(false);
  function hold() {
    dragging.current = true;
    setHeld(true);
  }
  function drop(nodes: FigureNode[]) {
    dragging.current = false;
    setHeld(false);
    for (const node of nodes) saving.place(moveOf(node.id, node.position));
    saving.flush();
  }
  function follow(changes: NodeChangeset<FigureNode>) {
    if (dragging.current) return;
    const arrows = changes.getByType("position").filter((change) => change.dragging === false && change.position);
    for (const change of arrows) saving.place(moveOf(change.id, change.position!));
    if (arrows.length) saving.flushLater();
  }
  const layout = map?.layout ?? 0;
  const moved = useMemo(() => activeOverrides(saving.overrides, layout), [saving.overrides, layout]);
  return { moved, held, failure: saving.failure, hold, drop, follow };
}

export type FigureMoves = ReturnType<typeof useFigureMoves>;
