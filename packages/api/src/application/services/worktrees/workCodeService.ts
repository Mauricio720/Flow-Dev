import type { CodeFingerprintReader } from "../../worktrees/codeFingerprint";
import { worktreeTargetOf } from "./worktreeRules";

type WorkCodeScope = { taskId: string; projectId: string };
type WorkCodeTask = { issueNumber: number | null; repository: { owner: string; name: string }; checkoutRoot: string | null; checkoutPath: string | null; mode: "worktree" | "checkout" | null };
type WorkCodeTaskReader = (input: WorkCodeScope) => Promise<WorkCodeTask | null>;

export class WorkCodeService {
  constructor(private readonly tasks: WorkCodeTaskReader, private readonly fingerprint: CodeFingerprintReader) {}

  async current(input: WorkCodeScope): Promise<string | null> {
    const task = await this.tasks(input);
    return task ? this.read(task) : null;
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
