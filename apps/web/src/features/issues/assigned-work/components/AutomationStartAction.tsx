"use client";

import { useAutomationContext } from "../automationContext";
import { AUTOMATE_LABEL, AUTOMATION_START_SUBMIT_LABEL } from "../automationCopy";
import { automationPlanReason, offersAutomationButton } from "../automationModel";
import { AutomationFormAction } from "./AutomationFormAction";
import { BarAction } from "./BarAction";

export function AutomationStartAction() {
  const automation = useAutomationContext();
  if (!automation?.operate || !automation.view) return null;
  const planReason = automationPlanReason(automation.view, automation.plan);
  if (planReason) return <BarAction type="button" size="sm" variant="tonal" className="self-start" disabledReason={planReason}>{AUTOMATE_LABEL}</BarAction>;
  if (!offersAutomationButton(automation.view)) return null;
  return <AutomationFormAction automation={automation} variant="tonal" label={AUTOMATE_LABEL} title={AUTOMATE_LABEL} submitLabel={AUTOMATION_START_SUBMIT_LABEL} defaults={automation.view.defaults} lockedStages={[]} onSubmit={(config) => automation.start(config)} />;
}
