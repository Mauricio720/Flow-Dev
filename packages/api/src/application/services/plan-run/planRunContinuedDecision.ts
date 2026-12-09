import type { PlanItemView } from "../tasks-set/planView";
import type { TaskSet } from "../tasks-set/taskSetTypes";
import type { ContinuationOutcome, PlanRunContinuation } from "./planRunContinuation";
import { exhaustedContinuationMessage, openTaskNumbers, questionStopMessage } from "./planRunPauseReasons";
import type { CurrentSession, PlanRunDecision } from "./planRunSelection";

export type ContinuedInput = { taskId: string; runId: string; sessionId: string | null; decision: PlanRunDecision; current: CurrentSession | null; items: PlanItemView[]; set: TaskSet };

const WAITING_STATUS = "waiting";
const FIRST_POSITION = 1;
const WAIT: PlanRunDecision = { kind: "wait" };

export async function continuedDecision(continuation: Pick<PlanRunContinuation, "continueSession">, input: ContinuedInput): Promise<PlanRunDecision> {
  const { decision, current, sessionId } = input;
  if (decision.kind !== "pause" || decision.code !== "session_unfinished") return decision;
  if (current?.status !== WAITING_STATUS || !sessionId) return decision;
  const index = input.items.findIndex((item) => item.id === current.itemId);
  const openNumbers = openTaskNumbers(input.items[index]!, input.set);
  const outcome = await continuation.continueSession({ taskId: input.taskId, runId: input.runId, sessionId, openNumbers });
  return decisionFor(outcome, { decision, position: index + FIRST_POSITION, openNumbers });
}

function decisionFor(outcome: ContinuationOutcome, context: { decision: Extract<PlanRunDecision, { kind: "pause" }>; position: number; openNumbers: string[] }): PlanRunDecision {
  if (outcome === "sent" || outcome === "pending") return WAIT;
  if (outcome === "question") return { ...context.decision, reason: questionStopMessage(context.position) };
  return { ...context.decision, reason: exhaustedContinuationMessage(context.position, context.openNumbers) };
}
