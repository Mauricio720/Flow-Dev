import type { PlanRunTurnState, PlanRunWorkerDao } from "../../database/dao/planRunWorkerDao";
import type { SessionMessageDao } from "../../terminal/sessionInteractionPorts";
import { requestKeyOf } from "../review/reviewRequestKeys";
import type { PlanLog } from "../tasks-set/planLog";
import { continueMessage } from "./planRunCopy";

export type PlanRunContinuationDeps = { worker: Pick<PlanRunWorkerDao, "turnState">; messages: Pick<SessionMessageDao, "insertUserMessage">; log: Pick<PlanLog, "runSessionContinued"> };
export type ContinuationTarget = { taskId: string; runId: string; sessionId: string; openNumbers: string[] };
export type ContinuationOutcome = "sent" | "pending" | "question" | "exhausted";

export const CONTINUE_LIMIT = 2;
const CONTINUE_REQUEST_PREFIX = "plan-run-continue";
const QUESTION_ENDING = /\?\s*$/;

export class PlanRunContinuation {
  constructor(private readonly deps: PlanRunContinuationDeps) {}

  async continueSession(target: ContinuationTarget): Promise<ContinuationOutcome> {
    const turn = await this.deps.worker.turnState(target.sessionId);
    if (awaitingReply(turn)) return "pending";
    if (QUESTION_ENDING.test(turn.lastAssistantText ?? "")) return "question";
    for (let attempt = 1; attempt <= CONTINUE_LIMIT; attempt += 1) {
      if (await this.send(target, attempt)) return "sent";
    }
    return "exhausted";
  }

  private async send(target: ContinuationTarget, attempt: number) {
    const requestKey = requestKeyOf(`${CONTINUE_REQUEST_PREFIX}:${target.sessionId}:${attempt}`);
    const { created } = await this.deps.messages.insertUserMessage({ sessionId: target.sessionId, content: continueMessage(target.openNumbers), requestKey });
    if (created) this.deps.log.runSessionContinued({ taskId: target.taskId, runId: target.runId, session: target.sessionId, attempt });
    return created;
  }
}

function awaitingReply(turn: PlanRunTurnState) {
  if (turn.queued) return true;
  if (!turn.lastUserMessageAt) return false;
  return !turn.lastTurnEndedAt || turn.lastTurnEndedAt <= turn.lastUserMessageAt;
}
