import { and, desc, eq } from "drizzle-orm";
import { effectiveChoice } from "../../../../application/services/worktrees/worktreeRules";
import { WORKTREE_MODE } from "../../../../application/worktrees/worktreeChoice";
import type { Database } from "../../client";
import { taskBaseIntegrations } from "../../schema";
import { readWorktreeChoiceState } from "../worktrees/drizzleWorktreeChoiceDao";

const PUBLICATION_MOMENT = "publication";
const CONFLICT_RESULT = "conflict";

export async function automationBaseConflict(database: Database, taskId: string) {
  const [latest] = await database.select({ result: taskBaseIntegrations.result, files: taskBaseIntegrations.files, createdAt: taskBaseIntegrations.createdAt }).from(taskBaseIntegrations).where(and(eq(taskBaseIntegrations.taskId, taskId), eq(taskBaseIntegrations.moment, PUBLICATION_MOMENT))).orderBy(desc(taskBaseIntegrations.createdAt)).limit(1);
  if (latest?.result !== CONFLICT_RESULT) return null;
  if (effectiveChoice(await readWorktreeChoiceState(database, taskId)).mode !== WORKTREE_MODE) return null;
  return { files: (latest.files as { path: string }[]).map((file) => file.path), createdAt: latest.createdAt };
}
