import type { WorktreeStartPoint, WorktreeStartPointReader } from "../../application/worktrees/worktreeStartPoint";
import type { BaseBranchSource } from "../../application/worktrees/baseBranchSource";
import { runGit } from "../terminal/gitCommands";
import { worktreeBranchPosition } from "./worktreeBranchPosition";

export class GitWorktreeStartPoint implements WorktreeStartPointReader {
  constructor(private readonly bases: BaseBranchSource) {}

  async read(input: { checkoutRoot: string; repository: string }): Promise<WorktreeStartPoint | null> {
    const head = await runGit(input.checkoutRoot, ["rev-parse", "--verify", "HEAD"]);
    if (!head.ok) return null;
    const branch = await runGit(input.checkoutRoot, ["symbolic-ref", "--quiet", "--short", "HEAD"]);
    if (!branch.ok) return null;
    const baseBranch = branch.stdout.trim();
    const base = await this.bases.fetch({ ...input, baseBranch });
    if (base.kind === "missing") return { kind: "local", baseBranch, reason: "missing" };
    if (base.kind === "unavailable") return { kind: "local", baseBranch, reason: "unavailable" };
    const position = await worktreeBranchPosition(input.checkoutRoot, head.stdout.trim(), base.sha);
    if (position === "equal" || position === "behind") return { kind: "remote", baseBranch, sha: base.sha };
    return { kind: "local", baseBranch, reason: position === "ahead" ? "ahead" : position === "diverged" ? "diverged" : "unavailable" };
  }
}
