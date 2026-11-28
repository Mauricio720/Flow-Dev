import { randomUUID } from "node:crypto";
import type { Sql } from "postgres";
import type { SeededUser } from "./seed";

const REVIEW_HOST = "e2e-review-host";
const REVIEW_FOLDER = "docs/specs/login";

export async function seedApprovedReviewCycle(sql: Sql, work: { taskId: string; projectId: string }, operator: SeededUser) {
  await sql`insert into task_review_cycles (task_id, project_id, host_id, started_by, request_key, reviewer_agent, reviewer_model, reviewer_effort, executor_agent, executor_model, executor_effort, tasks_folder, partial, state) values (${work.taskId}, ${work.projectId}, ${REVIEW_HOST}, ${operator.id}, ${randomUUID()}, 'claude', 'opus', 'max', 'claude', 'opus', 'max', ${REVIEW_FOLDER}, false, 'approved')`;
}
