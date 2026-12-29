"use client";

import { useEffect, useState, type DragEvent } from "react";
import { acceptDrag, carries, readDrag, type DragKind, type DragPayload } from "../planDragData";

type Input = { enabled: boolean; accepts: DragKind[]; onDrop: (payload: DragPayload) => void };

export function useDropTarget({ enabled, accepts, onDrop }: Input) {
  const [over, setOver] = useState(false);
  useEffect(() => {
    if (!over) return undefined;
    const clear = () => setOver(false);
    document.addEventListener("dragend", clear);
    return () => document.removeEventListener("dragend", clear);
  }, [over]);
  if (!enabled) return { over: false, props: {} };
  const hover = (event: DragEvent) => {
    if (!carries(event, accepts)) return;
    acceptDrag(event);
    setOver(true);
  };
  const leave = (event: DragEvent) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false);
  };
  const drop = (event: DragEvent) => {
    setOver(false);
    if (!carries(event, accepts)) return;
    event.preventDefault();
    event.stopPropagation();
    const payload = readDrag(event);
    if (payload) onDrop(payload);
  };
  return { over, props: { onDragEnter: hover, onDragOver: hover, onDragLeave: leave, onDrop: drop, "data-drop-over": over || undefined } };
}

export const DROP_OVER = "border-project bg-project-wash outline-2 outline-project";
