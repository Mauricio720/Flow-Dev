import { freshAttempt, pause, retryRequest, type AutomationDecision, type DecisionInput } from "./automationDecisionTypes";
import { stageFailureReason, stageStoppedReason } from "./automationPauseReasons";

export function decidePublication(input: DecisionInput): AutomationDecision {
  const publication = input.situation.publication;
  if (!publication) return { kind: "start", stage: "publication" };
  if (publication.state === "opened") return { kind: "complete" };
  if (publication.state !== "blocked") return { kind: "wait" };
  if (freshAttempt(input, publication.finishedAt)) return retryRequest("publication");
  if (publication.usageLimited) return pause("publication", "usage_limit", stageFailureReason("publication", publication.usageLimited));
  if (publication.endedByOperator) return pause("publication", "stage_stopped", stageStoppedReason("publication"));
  if (input.retries === 0) return retryRequest("publication");
  return pause("publication", "stage_failed", stageFailureReason("publication", publication.failure));
}
