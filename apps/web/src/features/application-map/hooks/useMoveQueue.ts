import { useEffect, useEffectEvent, useRef } from "react";
import type { MapMove } from "../mapContract";

const ARROW_SETTLE_MS = 600;

export function useMoveQueue(send: (positions: MapMove[]) => void) {
  const queue = useRef(new Map<string, MapMove>());
  const timer = useRef<number | undefined>(undefined);
  function flush() {
    window.clearTimeout(timer.current);
    const positions = [...queue.current.values()];
    queue.current.clear();
    if (positions.length) send(positions);
  }
  function enqueue(move: MapMove) {
    queue.current.set(move.entityId, move);
  }
  function flushLater() {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, ARROW_SETTLE_MS);
  }
  const flushOnLeave = useEffectEvent(flush);
  useEffect(() => () => flushOnLeave(), []);
  return { enqueue, flush, flushLater };
}
