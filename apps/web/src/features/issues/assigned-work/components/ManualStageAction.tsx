"use client";

import type { ReactNode } from "react";
import { useManualActionsHidden } from "../hooks/useManualActionsHidden";

export function ManualStageAction({ children }: { children: ReactNode }) {
  return useManualActionsHidden() ? null : children;
}
