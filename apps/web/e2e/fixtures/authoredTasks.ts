import type { Sql } from "postgres";
import { retryOnDeadlock } from "./retryOnDeadlock";

const APPEND_ONLY_TABLES = ["task_command_receipts", "task_messages", "task_draft_revisions"] as const;
const DEPENDENT_TABLES = ["task_map_links", "task_command_receipts", "task_operations", "task_messages", "task_draft_revisions", "task_repository_snapshots"] as const;

export async function removeAuthoredTasks(sql: Sql, projectId: string) {
  await retryOnDeadlock(() => sql.begin(async (transaction) => {
    const tasks = transaction`select id from tasks where project_id = ${projectId}`;
    for (const table of APPEND_ONLY_TABLES) await transaction.unsafe(`alter table ${table} disable trigger ${table}_append_only`);
    await transaction`update tasks set active_operation_id = null, current_revision_id = null where project_id = ${projectId}`;
    for (const table of DEPENDENT_TABLES) await transaction`delete from ${transaction(table)} where task_id in (${tasks})`;
    for (const table of APPEND_ONLY_TABLES) await transaction.unsafe(`alter table ${table} enable trigger ${table}_append_only`);
    await transaction`delete from tasks where project_id = ${projectId}`;
  }));
}
