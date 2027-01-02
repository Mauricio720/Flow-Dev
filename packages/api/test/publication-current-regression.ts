import { worktreeTargetOf } from "../src/application/services/worktrees/worktreeRules";
import { taskReviewCycles } from "../src/infra/database/schema";
import { ExecGitCheckoutInspector } from "../src/infra/terminal/execGitCheckoutInspector";
import { createWorkCodeService } from "../src/infra/workCodeComposition";
import { GitWorktreeManager } from "../src/infra/worktrees/gitWorktreeManager";
import type { worktreeWorld } from "./worktree-support";

const ISSUE_NUMBER = 41;

export async function seedCurrentRegression(work: Awaited<ReturnType<typeof worktreeWorld>>, hostId: string) {
  const ensured = await new GitWorktreeManager(new ExecGitCheckoutInspector()).ensure(worktreeTargetOf(work.clone, ISSUE_NUMBER));
  if (ensured.kind !== "ready") throw new Error("Publication fixture worktree unavailable");
  const scope = { taskId: work.setup.taskId, projectId: work.setup.project.id };
  const codeTree = await createWorkCodeService(work.setup.database).current(scope);
  await work.setup.database.insert(taskReviewCycles).values({ ...scope, hostId, startedBy: work.setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "sonnet", reviewerEffort: "high", executorAgent: "claude", executorModel: "opus", executorEffort: "max", tasksFolder: "docs/specs/login", partial: false, kind: "regression", stepRole: "regression", state: "approved", codeTree });
}
