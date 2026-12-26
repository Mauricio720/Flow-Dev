import type { AutomationPauseCode } from "./automationTypes";
import { firstPendingStage } from "./automationProgress";
import { stageWorking } from "./automationStageState";
import type { DecisionInput } from "./automationDecisionTypes";

export function decidePausedAutomation(input: DecisionInput & { pauseCode: AutomationPauseCode }): { kind: "wait" } | { kind: "resume" } | { kind: "complete" } {
  if (input.situation.publication?.state === "opened") return { kind: "complete" };
  if (input.pauseCode === "operator" || input.pauseCode === "work_changed") return { kind: "wait" };
  if (stageWorking(input.stage, input.situation)) return { kind: "resume" };
  const pending = firstPendingStage(input);
  return pending !== input.stage ? { kind: "resume" } : { kind: "wait" };
}
