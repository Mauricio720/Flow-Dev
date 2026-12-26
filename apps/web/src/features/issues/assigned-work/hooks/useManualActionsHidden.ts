"use client";

import { useAutomationContext } from "../automationContext";
import { hidesManualActions } from "../automationStageLock";

export function useManualActionsHidden(): boolean {
  return hidesManualActions(useAutomationContext()?.view?.automation ?? null);
}
