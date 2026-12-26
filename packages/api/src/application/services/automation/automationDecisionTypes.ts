import type { AutomationSituation } from "./automationSituationTypes";
import type { AutomationConfig, AutomationPauseCode, AutomationStage, AutomationStageRules } from "./automationTypes";

export type DecisionInput = { config: AutomationConfig; stage: AutomationStage; rules: AutomationStageRules; retries: number; regressionReruns: number; resumedAt?: Date | null; situation: AutomationSituation };
export type PauseDecision = { kind: "pause"; stage: AutomationStage; code: AutomationPauseCode; reason: string };
export type AutomationDecision = { kind: "wait" } | { kind: "start"; stage: AutomationStage } | { kind: "adopt"; stage: AutomationStage } | { kind: "request"; stage: AutomationStage; action: "accept" | "fix" | "retry" } | PauseDecision | { kind: "complete" };

export function pause(stage: AutomationStage, code: AutomationPauseCode, reason: string): PauseDecision {
  return { kind: "pause", stage, code, reason };
}

export function retryRequest(stage: AutomationStage): AutomationDecision {
  return { kind: "request", stage, action: "retry" };
}

export function resumedAfter(input: DecisionInput, stoppedAt: Date | null | undefined) {
  return Boolean(input.resumedAt && stoppedAt && input.resumedAt >= stoppedAt);
}

export function freshAttempt(input: DecisionInput, stoppedAt: Date | null | undefined) {
  return input.retries === 0 && resumedAfter(input, stoppedAt);
}
