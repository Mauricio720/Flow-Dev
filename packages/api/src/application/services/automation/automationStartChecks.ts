import { TaskError } from "../tasks/taskErrors";
import type { AutomationSituation } from "./automationSituationTypes";
import type { AutomationWorkFacts } from "./automationWorkFacts";
import { automationEligibility, type EligibilityOptions } from "./automationEligibility";
import { parseAutomationConfig, requireStageShape } from "./automationConfigParse";
import { firstPendingStage } from "./automationProgress";

type StartCheck = { config: unknown; situation: AutomationSituation; work: AutomationWorkFacts } & EligibilityOptions;

export function validateAutomationStart({ config, situation, work, approvingCriteria }: StartCheck) {
  const parsed = parseAutomationConfig(config);
  const eligibility = automationEligibility(situation, work, { approvingCriteria });
  if (!eligibility.available) throw new TaskError("automation_unavailable", { message: eligibility.reason ?? "O trabalho não pode ser automatizado." });
  requireStageShape(situation.route, parsed);
  return { config: parsed, stage: firstPendingStage({ config: parsed, situation }) ?? "publication" };
}
