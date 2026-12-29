"use client";

import { useEffect, useRef } from "react";
import type { TaskDetail } from "../contract";
import { sessionActivityKeyOf } from "../sessionActivityKey";
import type { AutomationControls } from "./useAutomation";

type Input = { controls: AutomationControls; detail: TaskDetail; planRevision: string | null; refresh: () => Promise<void> };

const NO_PLAN = "none";

function useOnChange(key: string | null, onChange: () => void) {
  const seen = useRef<string | null>(null);
  const action = useRef(onChange);
  useEffect(() => {
    action.current = onChange;
  });
  useEffect(() => {
    if (key === null) return;
    if (seen.current !== null && seen.current !== key) action.current();
    seen.current = key;
  }, [key]);
}

export function useAutomationSync({ controls, detail, planRevision, refresh }: Input) {
  const { view } = controls;
  const revision = view ? `${view.automation?.id ?? "none"}:${view.automation?.revision ?? 0}` : null;
  useOnChange(revision, () => void refresh());
  useOnChange(sessionActivityKeyOf(detail), () => void controls.refresh());
  useOnChange(planRevision ?? NO_PLAN, () => void controls.refresh());
}
