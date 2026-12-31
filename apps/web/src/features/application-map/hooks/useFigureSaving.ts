"use client";

import { useState } from "react";
import { savedOverrides, withOverride, withoutOverrides, type FigureOverrides } from "../figureOverrides";
import { mapClient } from "../mapClient";
import type { MapMove } from "../mapContract";
import { MOVE_FAILED } from "../mapCopy";
import { useMoveQueue } from "./useMoveQueue";

export function useFigureSaving(projectId: string) {
  const [overrides, setOverrides] = useState<FigureOverrides>(new Map());
  const [failure, setFailure] = useState<string | null>(null);
  async function send(positions: MapMove[]) {
    const ids = positions.map((position) => position.entityId);
    try {
      const { layout } = await mapClient.move(projectId, positions);
      setOverrides((current) => savedOverrides(current, ids, layout));
    } catch {
      setOverrides((current) => withoutOverrides(current, ids));
      setFailure(MOVE_FAILED);
    }
  }
  const { enqueue, flush, flushLater } = useMoveQueue((positions) => void send(positions));
  function place(move: MapMove) {
    setFailure(null);
    enqueue(move);
    setOverrides((current) => withOverride(current, move));
  }
  return { overrides, failure, place, flush, flushLater };
}
