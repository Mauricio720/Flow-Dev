import { decideAutomation } from "./automationDecision";
import { pause, resumedAfter, retryRequest, type AutomationDecision, type DecisionInput } from "./automationDecisionTypes";
import { stageFailureReason, stageStoppedReason } from "./automationPauseReasons";
import type { ExecutionSituation } from "./automationSituationTypes";
import { awaitsPlanResume, directOpen, directPassed } from "./automationStageState";

const RETRYABLE_PLAN_CODES = ["session_launch_failed", "launch_refused"];
const GUARDED_PLAN_CODES = ["claim_lost", "planning_not_approved", "task_set_unreadable", "folder_changed", "session_empty"];
const WAITING_PLAN_CODES = ["session_unfinished", "nothing_to_start"];
const ENDED_STATUSES = ["ended", "launch_failed"];
const DIRECT_ENDED_REASON = "A sessão da Execução terminou antes de a revisão ser concluída.";

export function decideExecutionAutomation(input: DecisionInput): AutomationDecision {
  const { execution } = input.situation;
  if (input.situation.busy || input.situation.needsAnswer) return { kind: "wait" };
  if (input.situation.route === "direct") return directExecution(input);
  if (execution.tasksComplete && !execution.planRunning) return decideAutomation(input);
  if (execution.planRunning) return { kind: "wait" };
  if (input.retries === 0 && awaitsPlanResume(execution, input.resumedAt)) return retryRequest("execution");
  if (execution.endedByOperator) return pause("execution", "stage_stopped", stageStoppedReason("execution"));
  return haltedExecution(input, planRetryable(execution)) ?? stoppedPlan(input);
}

function planRetryable(execution: ExecutionSituation) {
  return RETRYABLE_PLAN_CODES.includes(execution.pauseCode ?? "") || execution.sessionStatus === "launch_failed" || execution.sessionStatus === "interrupted";
}

function haltedExecution(input: DecisionInput, retryable: boolean): AutomationDecision | null {
  const { execution } = input.situation;
  if (execution.usageLimited && !resumedAfter(input, execution.usageLimitedAt)) return pause("execution", "usage_limit", stageFailureReason("execution", execution.usageLimited));
  if (execution.interruptedByOperatorAt && !resumedAfter(input, execution.interruptedByOperatorAt)) return pause("execution", "stage_stopped", stageStoppedReason("execution"));
  if (!retryable) return null;
  if (input.retries === 0) return retryRequest("execution");
  return pause("execution", "stage_failed", stageFailureReason("execution", execution.failure ?? execution.pauseReason));
}

function stoppedPlan(input: DecisionInput): AutomationDecision {
  const { execution } = input.situation;
  const reason = execution.pauseReason ?? execution.failure;
  if (GUARDED_PLAN_CODES.includes(execution.pauseCode ?? "")) return pause("execution", "work_changed", reason ?? "A execução do plano não pode continuar.");
  if (WAITING_PLAN_CODES.includes(execution.pauseCode ?? "")) return pause("execution", "plan_waiting", reason ?? "A execução do plano aguarda uma resposta.");
  if (execution.state !== "completed" || execution.tasksComplete) return decideAutomation(input);
  return execution.planProblem ? pause("execution", "work_changed", execution.planProblem) : { kind: "start", stage: "execution" };
}

function directExecution(input: DecisionInput): AutomationDecision {
  const { execution } = input.situation;
  if (directPassed(execution)) return decideAutomation(input);
  if (execution.state === "blocked" && execution.verdict === "blocked") return pause("execution", "criteria_blocked", "A revisão da execução encontrou bloqueio");
  if (execution.state === "blocked" && execution.verdict === "pending") return pause("execution", "round_limit", "A revisão da execução chegou ao limite de rodadas sem aprovação");
  if (execution.endedByOperator) return pause("execution", "stage_stopped", stageStoppedReason("execution"));
  const halted = haltedExecution(input, execution.sessionStatus === "interrupted");
  if (halted) return halted;
  if (!directOpen(execution)) return decideAutomation(input);
  if (!ENDED_STATUSES.includes(execution.sessionStatus ?? "")) return { kind: "wait" };
  return pause("execution", "stage_failed", execution.failure ?? DIRECT_ENDED_REASON);
}
