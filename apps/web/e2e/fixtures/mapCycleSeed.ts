import { randomUUID } from "node:crypto";
import { hostname, userInfo } from "node:os";
import type { Sql } from "postgres";
import { seedApprovedRegression } from "./regressionCycleSeed";
import type { SeededUser } from "./seed";

type Work = { taskId: string; projectId: string };
type LinkInput = { work: Work; operator: SeededUser; entityName: string; order?: number };
type RegressionInput = { work: Work; operator: SeededUser; folder: string; branch: string };

export async function seedMapLink(sql: Sql, { work, operator, entityName, order = 0 }: LinkInput) {
  const [entity] = await sql`select map_entities.id, map_entities.map_id from map_entities join project_maps on project_maps.id = map_entities.map_id where project_maps.project_id = ${work.projectId} and map_entities.name = ${entityName}`;
  await sql`insert into task_map_links (task_id, map_id, entity_id, operation, intent, base_revision, created_by_user_id, updated_by_user_id, created_at) values (${work.taskId}, ${entity!.map_id}, ${entity!.id}, 'change', ${`Ajustar ${entityName}`}, 0, ${operator.id}, ${operator.id}, now() + ${order} * interval '1 second')`;
}

const workerHostId = () => `${hostname()}:${userInfo().username}`;

export async function seedTaskMachine(sql: Sql, taskId: string) {
  const hostId = workerHostId();
  await sql`insert into task_machines (task_id, host_id) values (${taskId}, ${hostId}) on conflict (task_id) do nothing`;
}

export async function seedFinishedRegression(sql: Sql, input: RegressionInput) {
  const { work, operator, folder, branch } = input;
  await seedApprovedRegression(sql, { work, operator, folder });
  const sessionId = randomUUID();
  await sql`insert into task_terminal_sessions (id, task_id, project_id, user_id, planning_decision_id, route, request_key, checkout_path, branch, dirty, status, runtime, purpose, ended_at) select ${sessionId}, id, project_id, ${operator.id}, planning_decision_id, 'direct_execution', ${randomUUID()}, ${folder}, ${branch}, false, 'ended', 'flow_dev', 'regression', now() from tasks where id = ${work.taskId}`;
  await sql`update task_review_cycles set execute_session_id = ${sessionId}, ended_at = now() where task_id = ${work.taskId} and kind = 'regression'`;
  await sql`update project_local_checkouts set host_id = ${workerHostId()} where user_id = ${operator.id} and project_id = ${work.projectId}`;
  await seedTaskMachine(sql, work.taskId);
}
