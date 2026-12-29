"use client";

import { useState } from "react";

export function useTaskPicks(selectable: string[]) {
  const [checked, setChecked] = useState<string[]>([]);
  const selected = selectable.filter((taskId) => checked.includes(taskId));
  const toggle = (taskId: string) => setChecked(selected.includes(taskId) ? selected.filter((id) => id !== taskId) : [...selected, taskId]);
  const toggleAll = () => setChecked(selected.length === selectable.length ? [] : selectable);
  const clear = () => setChecked([]);
  const dragged = (taskId: string) => (selected.includes(taskId) ? selected : [taskId]);
  return { selected, toggle, toggleAll, clear, dragged };
}
