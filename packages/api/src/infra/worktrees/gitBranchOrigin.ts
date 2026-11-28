import type { BranchOriginReader } from "../../application/worktrees/branchOrigin";
import { runGit } from "../terminal/gitCommands";

export class GitBranchOrigin implements BranchOriginReader {
  async defaultBase(input: { checkoutRoot: string; branch: string }) {
    const configured = await runGit(input.checkoutRoot, ["config", "--get", `branch.${input.branch}.flowbase`]);
    if (configured.ok && configured.stdout.trim()) return configured.stdout.trim();
    const originHead = await runGit(input.checkoutRoot, ["symbolic-ref", "--quiet", "--short", "refs/remotes/origin/HEAD"]);
    return originHead.ok ? originHead.stdout.trim().replace(/^origin\//, "") : null;
  }

  async isValidBranchName(input: { checkoutRoot: string; name: string }) {
    return (await runGit(input.checkoutRoot, ["check-ref-format", "--branch", input.name])).ok;
  }
}
