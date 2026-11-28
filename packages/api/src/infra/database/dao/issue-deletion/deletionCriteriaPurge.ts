import { sql } from "drizzle-orm";
import type { Database } from "../../client";

export async function purgeAcceptanceCriteria(database: Database, taskId: string) {
  await database.execute(sql`DELETE FROM task_review_rounds WHERE cycle_id IN (SELECT id FROM task_review_cycles WHERE task_id = ${taskId} AND criteria_id IS NOT NULL)`);
  await database.execute(sql`DELETE FROM task_review_cycles WHERE task_id = ${taskId} AND criteria_id IS NOT NULL`);
  return database.execute(sql`DELETE FROM task_acceptance_criteria WHERE task_id = ${taskId}`);
}
