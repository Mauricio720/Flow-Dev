import { randomUUID } from "node:crypto";
import type { Sql } from "postgres";
import type { SeededUser } from "./seed";

const REVIEW_HOST = "e2e-review-host";
const REVIEW_FOLDER = "docs/specs/login";

type Work = { taskId: string; projectId: string };
type SeedInput = { work: Work; operator: SeededUser; state: "approved" | "accepted" };

async function seedReviewCycle(sql: Sql, { work, operator, state }: SeedInput) {
  await sql`insert into task_review_cycles (task_id, project_id, host_id, started_by, request_key, reviewer_agent, reviewer_model, reviewer_effort, executor_agent, executor_model, executor_effort, tasks_folder, partial, state) values (${work.taskId}, ${work.projectId}, ${REVIEW_HOST}, ${operator.id}, ${randomUUID()}, 'claude', 'opus', 'max', 'claude', 'opus', 'max', ${REVIEW_FOLDER}, false, ${state})`;
}

export const seedApprovedReviewCycle = (sql: Sql, work: Work, operator: SeededUser) => seedReviewCycle(sql, { work, operator, state: "approved" });

export const seedAcceptedReviewCycle = (sql: Sql, work: Work, operator: SeededUser) => seedReviewCycle(sql, { work, operator, state: "accepted" });
