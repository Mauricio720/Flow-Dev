import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import type { Sql } from "postgres";
import type { SeededUser } from "./seed";

const REGRESSION_HOST = "e2e-review-host";
const REGRESSION_FOLDER = "docs/specs/login";

type SeedInput = { work: { taskId: string; projectId: string }; operator: SeededUser; folder: string };

function committedTree(folder: string) {
  return execFileSync("git", ["rev-parse", "HEAD^{tree}"], { cwd: folder, encoding: "utf8" }).trim();
}

export async function seedApprovedRegression(sql: Sql, { work, operator, folder }: SeedInput) {
  await sql`insert into task_review_cycles (task_id, project_id, host_id, started_by, request_key, reviewer_agent, reviewer_model, reviewer_effort, executor_agent, executor_model, executor_effort, tasks_folder, partial, kind, step_role, state, code_tree) values (${work.taskId}, ${work.projectId}, ${REGRESSION_HOST}, ${operator.id}, ${randomUUID()}, 'claude', 'opus', 'max', 'claude', 'opus', 'max', ${REGRESSION_FOLDER}, false, 'regression', 'regression', 'approved', ${committedTree(folder)})`;
}
