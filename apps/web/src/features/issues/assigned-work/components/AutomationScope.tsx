"use client";

import type { ReactNode } from "react";
import { AutomationContext, type AutomationContextValue, type AutomationPlanSessions } from "../automationContext";
import type { AutomationStage } from "../automationContract";
import { stageTabOf } from "../automationModel";
import { automationWaitNote } from "../automationWaitNote";
import type { TaskDetail } from "../contract";
import type { ExecutionReviewData } from "../executionReviewContract";
import { useAgentCatalog } from "../hooks/useAgentCatalog";
import { useAutomation } from "../hooks/useAutomation";
import { useAutomationSync } from "../hooks/useAutomationSync";

type Props = { detail: TaskDetail; enabled: boolean; operate: boolean; plan: AutomationPlanSessions | null; reviewer: ExecutionReviewData["reviewer"] | null; refresh: () => Promise<void>; focusTab: (id: string) => void; children: ReactNode };

export function AutomationScope({ detail, enabled, operate, plan, reviewer, refresh, focusTab, children }: Props) {
  const scope = { projectId: detail.task.projectId, taskId: detail.task.id };
  const controls = useAutomation(scope, enabled);
  const agents = useAgentCatalog(scope, enabled && operate);
  useAutomationSync({ controls, detail, planRevision: plan?.revision ?? null, refresh });
  const waitNote = automationWaitNote(controls.view, detail.execution.sessions);
  const showStage = (stage: AutomationStage) => {
    const tab = stageTabOf(stage, controls.view?.route ?? "plan");
    if (tab) focusTab(tab);
  };
  const value: AutomationContextValue = { ...controls, agents, operate, plan, reviewer, waitNote, showStage };
  return <AutomationContext.Provider value={value}>{children}</AutomationContext.Provider>;
}
