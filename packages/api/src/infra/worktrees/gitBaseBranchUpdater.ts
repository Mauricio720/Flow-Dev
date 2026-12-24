import type { BaseBranchUpdater, BaseUpdate, BaseUpdateInput } from "../../application/worktrees/baseBranchUpdater";
import type { BranchOriginReader } from "../../application/worktrees/branchOrigin";
import type { RemoteBranchReader } from "../../application/worktrees/remoteBranch";
import { runGit } from "../terminal/gitCommands";
import { worktreeBranchPosition } from "./worktreeBranchPosition";

const MERGE_TIMEOUT_MS = 60_000;
const FAST_FORWARD = ["merge", "--ff-only", "--no-autostash", "--no-overwrite-ignore"];

export class GitBaseBranchUpdater implements BaseBranchUpdater {
  constructor(private readonly origins: Pick<BranchOriginReader, "defaultBase">, private readonly remotes: RemoteBranchReader) {}

  async update(input: BaseUpdateInput): Promise<BaseUpdate> {
    const head = await runGit(input.path, ["symbolic-ref", "--quiet", "--short", "HEAD"]);
    if (!head.ok || head.stdout.trim() !== input.branch) return "skipped";
    const ref = await this.fetchBase(input);
    if (!ref) return "skipped";
    const position = await worktreeBranchPosition(input.path, "HEAD", ref);
    if (position === "equal" || position === "ahead") return "current";
    if (position !== "behind") return "skipped";
    return (await runGit(input.path, [...FAST_FORWARD, ref], MERGE_TIMEOUT_MS)).ok ? "updated" : "skipped";
  }

  private async fetchBase({ checkoutRoot, branch, repository }: BaseUpdateInput) {
    const base = await this.origins.defaultBase({ checkoutRoot, branch });
    if (!base || base === branch) return null;
    const found = await this.remotes.lookup({ checkoutRoot, repository, branch: base });
    if (found.kind !== "found") return null;
    const fetched = await this.remotes.fetch({ checkoutRoot, remote: found.remote, branch: base });
    return fetched.kind === "fetched" ? fetched.ref : null;
  }
}
