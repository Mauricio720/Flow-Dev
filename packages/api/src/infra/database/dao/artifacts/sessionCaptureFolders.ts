import { posix } from "node:path";
import type { CaptureFolder } from "../../../../application/database/dao/artifactCaptureDao";
import { PLAN_EXECUTION_SKILL } from "../../../../application/services/terminal/planCaptureRule";
import type { Database } from "../../client";
import type { LockedSessionRow } from "../terminal/lockedSessionFolder";
import { DrizzleTaskSetReadDao } from "./drizzleTaskSetReadDao";

const GENERATE_TASKS_PURPOSE = "generate_tasks";
const SPEC_TO_TASKS_SKILL = "spec-to-tasks";
const REPOSITORY_ROOT = ".";

async function specFolders(database: Database, taskId: string): Promise<CaptureFolder[]> {
  const specs = await new DrizzleTaskSetReadDao(database).specs(taskId);
  const folders = new Set(specs.map((spec) => posix.dirname(spec.path)).filter((folder) => folder !== REPOSITORY_ROOT));
  return [...folders].map((folder) => ({ folder, skill: SPEC_TO_TASKS_SKILL }));
}

export function captureFoldersOf(database: Database, found: LockedSessionRow): Promise<CaptureFolder[]> {
  if (found.row.purpose === GENERATE_TASKS_PURPOSE) return specFolders(database, found.row.taskId);
  const folders = found.captureFolder === null ? [] : [{ folder: found.captureFolder, skill: PLAN_EXECUTION_SKILL }];
  return Promise.resolve(folders);
}
