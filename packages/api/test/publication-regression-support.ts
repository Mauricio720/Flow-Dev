import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { and, eq } from "drizzle-orm";
import { createWorkCodeService } from "../src/infra/workCodeComposition";
import { taskReviewCycles } from "../src/infra/database/schema";
import { realPublicationFixture } from "./publication-support";

export async function publicationRegressionWorld() {
  const fixture = await realPublicationFixture();
  const { setup, worktree } = fixture.work;
  const scope = { taskId: setup.taskId, projectId: setup.project.id };
  const stage = () => fixture.service.stage(scope);
  const write = async (path: string, content: string) => {
    await mkdir(dirname(join(worktree, path)), { recursive: true });
    await writeFile(join(worktree, path), content);
  };
  const regressionRows = and(eq(taskReviewCycles.taskId, setup.taskId), eq(taskReviewCycles.kind, "regression"));
  const setRegression = (patch: Partial<typeof taskReviewCycles.$inferInsert>) => setup.database.update(taskReviewCycles).set(patch).where(regressionRows);
  const removeRegression = () => setup.database.delete(taskReviewCycles).where(regressionRows);
  const currentTree = () => createWorkCodeService(setup.database).current(scope);
  const startInput = () => ({ ...scope, actorId: setup.ownerId, requestKey: crypto.randomUUID(), baseBranch: "main", choice: { agent: "claude" as const, model: "opus", effort: "max" } });
  return { ...fixture, scope, stage, write, setRegression, removeRegression, currentTree, startInput };
}
