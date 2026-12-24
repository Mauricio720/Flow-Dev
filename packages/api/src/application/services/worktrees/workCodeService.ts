import type { CodeFingerprintReader } from "../../worktrees/codeFingerprint";
import { worktreeTargetOf } from "./worktreeRules";

type WorkCodeTask = { issueNumber: number | null; checkoutRoot: string | null; checkoutPath: string | null; mode: "worktree" | "checkout" | null };
type WorkCodeTaskReader = (input: { taskId: string; projectId: string }) => Promise<WorkCodeTask | null>;

export class WorkCodeService {
  constructor(private readonly tasks: WorkCodeTaskReader, private readonly fingerprint: CodeFingerprintReader) {}

  async current(input: { taskId: string; projectId: string }): Promise<string | null> {
    const task = await this.tasks(input);
    if (!task) return null;
    const folder = this.folderFor(task);
    return folder ? this.fingerprint.read(folder) : null;
  }

  private folderFor(task: WorkCodeTask) {
    if (task.mode === "worktree") {
      if (!task.checkoutRoot || !task.issueNumber) return null;
      return worktreeTargetOf(task.checkoutRoot, task.issueNumber).path;
    }
    return task.checkoutPath;
  }
}
