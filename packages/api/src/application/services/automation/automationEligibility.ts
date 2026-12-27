import { WORK_CLOSED_MESSAGE } from "../worktrees/worktreeErrorCatalog";
import { taskErrorMessage } from "../tasks/taskErrorMessage";
import type { AutomationSituation } from "./automationSituationTypes";
import type { AutomationWorkFacts } from "./automationWorkFacts";

export type AutomationEligibility = { available: boolean; reason: string | null };
export type EligibilityOptions = { approvingCriteria: boolean };

export const MISSING_CRITERIA_MESSAGE = "Aprove os critérios de aceite antes de automatizar.";
export const MISSING_REVIEWER_MESSAGE = "A última sessão de execução não tem revisor gravado. Abra uma sessão nova.";

export function automationEligibility(situation: AutomationSituation, work: AutomationWorkFacts, options: EligibilityOptions = { approvingCriteria: false }): AutomationEligibility {
  const reason = workBlockReason(situation, work) ?? (situation.route === "plan" ? work.planProblem : directBlockReason(work, options));
  return { available: reason === null, reason };
}

export function criteriaApprovalRequired(situation: AutomationSituation, work: AutomationWorkFacts) {
  return automationEligibility(situation, work, { approvingCriteria: true }).available && !automationEligibility(situation, work).available;
}

export function planRequired(situation: AutomationSituation, work: AutomationWorkFacts) {
  return situation.route === "plan" && work.planProblem !== null && workBlockReason(situation, work) === null;
}

function workBlockReason(situation: AutomationSituation, work: AutomationWorkFacts) {
  if (work.pullRequestOpened || situation.publication?.state === "opened") return "A PR já está aberta.";
  if (!work.planningApproved) return "Aprove o planejamento antes de automatizar.";
  if (work.workClosed) return WORK_CLOSED_MESSAGE;
  if (work.otherMachine) return taskErrorMessage("work_on_other_machine", { machine: work.otherMachine });
  if (!work.serviceRunning) return taskErrorMessage("session_service_offline");
  return null;
}

function directBlockReason(work: AutomationWorkFacts, { approvingCriteria }: EligibilityOptions) {
  if (!work.reviewerRecorded) return MISSING_REVIEWER_MESSAGE;
  if (work.criteria === "approved" || (work.criteria === "pending" && approvingCriteria)) return null;
  return MISSING_CRITERIA_MESSAGE;
}
