import type { Sql } from "postgres";
import { seedApprovedReviewCycle } from "./reviewCycleSeed";
import type { SeededProject, SeededUser } from "./seed";
import { MANIFEST, TASKS_FOLDER, taskFile } from "./taskPlanScripts";
import type { WorkSeed } from "./workSeed";

const COMPLETED_TASK_FILES = [
  { path: `${TASKS_FOLDER}/_tasks.md`, content: MANIFEST },
  { path: `${TASKS_FOLDER}/task_01.md`, content: taskFile("01", "completed", true) },
  { path: `${TASKS_FOLDER}/task_02.md`, content: taskFile("02", "completed", true) },
];

type QaWorkInput = { workSeed: WorkSeed; db: Sql; project: SeededProject; operator: SeededUser };

export async function seedReviewedWork({ workSeed, db, project, operator }: QaWorkInput) {
  const work = await workSeed.approvedWork(project, operator);
  const scope = { taskId: work.taskId, projectId: project.id };
  await workSeed.taskSet(scope, COMPLETED_TASK_FILES);
  await seedApprovedReviewCycle(db, scope, operator);
  return work;
}

export async function seedVerifiedClone(db: Sql, input: { project: SeededProject; operator: SeededUser; path: string }) {
  await db`insert into project_local_checkouts (user_id, project_id, path, verified_at) values (${input.operator.id}, ${input.project.id}, ${input.path}, now())`;
}
