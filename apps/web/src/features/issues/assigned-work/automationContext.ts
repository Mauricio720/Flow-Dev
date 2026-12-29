"use client";

import { createContext, useContext } from "react";
import type { AutomationStage } from "./automationContract";
import type { ExecutionReviewData } from "./executionReviewContract";
import type { AutomationControls } from "./hooks/useAutomation";
import type { AgentChoice, AgentOption } from "./terminalContract";

export type AutomationPlanSessions = { choices: AgentChoice[]; dirty: boolean; revision: string };

export type AutomationContextValue = AutomationControls & { agents: AgentOption[]; operate: boolean; plan: AutomationPlanSessions | null; reviewer: ExecutionReviewData["reviewer"] | null; waitNote: string | null; showStage: (stage: AutomationStage) => void };

export const AutomationContext = createContext<AutomationContextValue | null>(null);

export function useAutomationContext() {
  return useContext(AutomationContext);
}
