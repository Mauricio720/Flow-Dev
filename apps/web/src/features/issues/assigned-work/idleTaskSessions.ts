import type { ExecutionSession } from "./executionContract";
import type { PlanRunView } from "./planContract";

const WAITING_STATUS: ExecutionSession["status"] = "waiting";
const RUNNING_RUN_STATE = "running";

export type IdleTaskSessionsInput = { sessions: ExecutionSession[]; readable: boolean; run: PlanRunView | null | undefined };

function finishedItsTurn(session: ExecutionSession, { readable, run }: IdleTaskSessionsInput) {
  if (session.status !== WAITING_STATUS) return false;
  if (session.purpose === "generate_tasks") return readable;
  return session.purpose === "plan_item" && run?.state === RUNNING_RUN_STATE;
}

export function idleTaskSessionIds(input: IdleTaskSessionsInput): readonly string[] {
  return input.sessions.filter((session) => finishedItsTurn(session, input)).map((session) => session.id);
}

export function withoutIdleSessions(sessions: ExecutionSession[], idleIds: readonly string[]): ExecutionSession[] {
  return sessions.filter((session) => !idleIds.includes(session.id));
}
