import type { BaseBranchUpdater } from "../../worktrees/baseBranchUpdater";
import type { CodeFingerprintReader } from "../../worktrees/codeFingerprint";
import { worktreeTargetOf } from "./worktreeRules";

type WorkCodeScope = { taskId: string; projectId: string };
type WorkCodeTask = { issueNumber: number | null; repository: { owner: string; name: string }; checkoutRoot: string | null; checkoutPath: string | null; mode: "worktree" | "checkout" | null };
type WorkCodeTaskReader = (input: WorkCodeScope) => Promise<WorkCodeTask | null>;

export class WorkCodeService {
  constructor(private readonly tasks: WorkCodeTaskReader, private readonly fingerprint: CodeFingerprintReader, private readonly base: BaseBranchUpdater) {}

  async current(input: WorkCodeScope): Promise<string | null> {
    const task = await this.tasks(input);
    return task ? this.read(task) : null;
  }

  async updatedFromBase(input: WorkCodeScope): Promise<string | null> {
    const task = await this.tasks(input);
    if (!task) return null;
    const target = this.targetOf(task);
    if (target && task.checkoutRoot) await this.base.update({ checkoutRoot: task.checkoutRoot, path: target.path, branch: target.branch, repository: `${task.repository.owner}/${task.repository.name}` });
    return this.read(task);
  }

  private read(task: WorkCodeTask) {
    const folder = task.mode === "worktree" ? this.targetOf(task)?.path : task.checkoutPath;
    return folder ? this.fingerprint.read(folder) : null;
  }

  private targetOf(task: WorkCodeTask) {
    if (task.mode !== "worktree" || !task.checkoutRoot || !task.issueNumber) return null;
    return worktreeTargetOf(task.checkoutRoot, task.issueNumber);
  }
}
