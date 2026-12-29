import type { DragEvent } from "react";
import { tasksText } from "./planBoardCopy";

export type DragPayload = { kind: "tasks"; taskIds: string[]; fromSession: boolean } | { kind: "session"; key: string };
export type DragKind = "tasks" | "session" | "assigned";

const DRAG_TYPES: Record<DragKind, string> = { tasks: "application/x-flow-dev-tasks", session: "application/x-flow-dev-session", assigned: "application/x-flow-dev-assigned" };
const MOVE_EFFECT = "move";
const SEPARATOR = ",";
const GROUP_BADGE = "fixed -top-96 left-0 rounded-lg bg-project px-3 py-2 text-sm font-semibold text-ground";

function showGroup(event: DragEvent, count: number) {
  if (count < 2 || typeof event.dataTransfer.setDragImage !== "function") return;
  const badge = document.createElement("div");
  badge.className = GROUP_BADGE;
  badge.textContent = tasksText(count);
  document.body.append(badge);
  event.dataTransfer.setDragImage(badge, 0, 0);
  setTimeout(() => badge.remove());
}

export function writeDrag(event: DragEvent, payload: DragPayload) {
  event.stopPropagation();
  event.dataTransfer.effectAllowed = MOVE_EFFECT;
  if (payload.kind === "session") return event.dataTransfer.setData(DRAG_TYPES.session, payload.key);
  event.dataTransfer.setData(DRAG_TYPES.tasks, payload.taskIds.join(SEPARATOR));
  if (payload.fromSession) event.dataTransfer.setData(DRAG_TYPES.assigned, String(payload.fromSession));
  showGroup(event, payload.taskIds.length);
}

export function carries(event: DragEvent, kinds: DragKind[]) {
  return kinds.some((kind) => [...event.dataTransfer.types].includes(DRAG_TYPES[kind]));
}

export function readDrag(event: DragEvent): DragPayload | null {
  const taskIds = event.dataTransfer.getData(DRAG_TYPES.tasks);
  if (taskIds) return { kind: "tasks", taskIds: taskIds.split(SEPARATOR), fromSession: Boolean(event.dataTransfer.getData(DRAG_TYPES.assigned)) };
  const key = event.dataTransfer.getData(DRAG_TYPES.session);
  return key ? { kind: "session", key } : null;
}

export function acceptDrag(event: DragEvent) {
  event.preventDefault();
  event.dataTransfer.dropEffect = MOVE_EFFECT;
}
