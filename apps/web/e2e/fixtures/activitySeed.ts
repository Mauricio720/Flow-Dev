import { randomUUID } from "node:crypto";
import type { Sql } from "postgres";
import type { SeededUser } from "./seed";

const RUNNING_STATUS = "running";
const CLAUDE_AGENT = "claude";
const STARTED_EVENT = "started";
const CHECKOUT_PATH = "/tmp/e2e-active-work";

export type RunningSessionInput = { taskId: string; projectId: string; operator: SeededUser; at: Date };

export async function seedRunningSession(db: Sql, input: RunningSessionInput) {
  const [task] = await db`select t.planning_decision_id as decision, d.selected_route as route from tasks t join task_planning_decisions d on d.id = t.planning_decision_id where t.id = ${input.taskId}`;
  const [session] = await db`insert into task_terminal_sessions (task_id, project_id, user_id, planning_decision_id, route, request_key, checkout_path, dirty, opened_at, started_at, last_signal_at, status, agent) values (${input.taskId}, ${input.projectId}, ${input.operator.id}, ${task!.decision}, ${task!.route}, ${randomUUID()}, ${CHECKOUT_PATH}, false, ${input.at}, ${input.at}, ${input.at}, ${RUNNING_STATUS}, ${CLAUDE_AGENT}) returning id`;
  await db`insert into task_terminal_events (session_id, kind, summary, occurred_at) values (${session!.id}, ${STARTED_EVENT}, 'Sessão iniciada', ${input.at})`;
}
