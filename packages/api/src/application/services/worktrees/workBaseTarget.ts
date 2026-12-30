import type { BaseTarget } from "../../worktrees/baseIntegrator";
import { worktreeTargetOf } from "./worktreeRules";

export type WorkBaseTask = { issueNumber: number | null; repository: { owner: string; name: string }; checkoutRoot: string | null; checkoutPath: string | null; mode: "worktree" | "checkout" | null };
export type WorkBaseTaskReader = (input: { taskId: string; projectId: string; operatorId?: string }) => Promise<WorkBaseTask | null>;

export const workBranchOf = (issueNumber: number) => `flow/issue-${issueNumber}`;

export function workBaseTarget(task: WorkBaseTask, baseBranch: string | null): BaseTarget | null {
  if (!task.checkoutRoot || !task.issueNumber || !baseBranch) return null;
  const path = task.mode === "worktree" ? worktreeTargetOf(task.checkoutRoot, task.issueNumber).path : task.checkoutPath;
  return path ? { checkoutRoot: task.checkoutRoot, path, branch: workBranchOf(task.issueNumber), repository: `${task.repository.owner}/${task.repository.name}`, baseBranch } : null;
}
