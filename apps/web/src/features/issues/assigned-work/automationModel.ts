import { fieldErrorsOf } from "@/lib/tasks/taskFailure";
import { trpcData } from "@/lib/trpc/error";
import type { AutomationPlanSessions } from "./automationContext";
import type { AutomationData, AutomationOutcome, AutomationStage, AutomationView } from "./automationContract";
import { AUTOMATION_ANSWER_HEADLINE, AUTOMATION_DONE_HEADLINE, AUTOMATION_FAILED, AUTOMATION_PAUSED_PREFIX, AUTOMATION_RUNNING_PREFIX, AUTOMATION_STAGE_NAMES } from "./automationCopy";
import { UNSAVED_PLAN_REASON } from "./automationFormCopy";
import { PUBLICATION_TAB_ID, QA_TAB_ID, REGRESSION_TAB_ID, REVIEW_TAB_ID, TASKS_TAB_ID } from "./stageTabs";

const STAGE_TABS: Record<AutomationStage, string> = { execution: TASKS_TAB_ID, review: REVIEW_TAB_ID, qa: QA_TAB_ID, regression: REGRESSION_TAB_ID, publication: PUBLICATION_TAB_ID };

export function isAutomationActive(automation: AutomationView | null | undefined): boolean {
  return automation?.state === "running" || automation?.state === "paused";
}

export function offersAutomation(data: AutomationData | null): boolean {
  if (!data || isAutomationActive(data.automation) || data.automation?.state === "completed") return false;
  return data.eligibility.available;
}

export function offersAutomationButton(data: AutomationData | null): boolean {
  return offersAutomation(data) && !data?.requiresCriteriaApproval;
}

export function automationPlanReason(data: AutomationData | null, plan: AutomationPlanSessions | null): string | null {
  if (!data?.requiresPlan || !plan || isAutomationActive(data.automation)) return null;
  return plan.dirty ? UNSAVED_PLAN_REASON : data.eligibility.reason;
}

export function automationHeadline(automation: AutomationView): string {
  if (automation.state === "completed") return AUTOMATION_DONE_HEADLINE;
  if (automation.state === "running" && automation.needsAnswer) return AUTOMATION_ANSWER_HEADLINE;
  const prefix = automation.state === "paused" ? AUTOMATION_PAUSED_PREFIX : AUTOMATION_RUNNING_PREFIX;
  return `${prefix} · ${AUTOMATION_STAGE_NAMES[automation.stage]}`;
}

export function stageTabOf(stage: AutomationStage, route: AutomationData["route"]): string | null {
  return stage === "execution" && route === "direct" ? null : STAGE_TABS[stage];
}

export function isStaleRead(current: AutomationData | null, next: AutomationData): boolean {
  const shown = current?.automation;
  return Boolean(shown && next.automation && shown.id === next.automation.id && next.automation.revision < shown.revision);
}

export function automationFailure(error: unknown): Extract<AutomationOutcome, { kind: "failed" }> {
  const data = trpcData(error);
  const message = error instanceof Error && data && "reason" in data ? error.message : AUTOMATION_FAILED;
  const fields = fieldErrorsOf(error);
  return { kind: "failed", message, field: fields.field ?? null, type: fields.type ?? null };
}
