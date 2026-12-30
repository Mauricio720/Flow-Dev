import type { PullRequestComparison, PullRequestComparisonInput, PullRequestMerge } from "../../application/worktrees/pullRequestMerge";
import type { BaseBranchSource } from "../../application/worktrees/baseBranchSource";
import { calculateMerge } from "./gitMergeCalculation";
import { fetchPullRequestHeads } from "./gitPullRequestHeads";
import { workSnapshot } from "./gitWorkSnapshot";

const REMOTE_REF_PREFIX = "refs/remotes/";

type Sides = { path: string; base: string; work: string; deadline: number };

export class GitPullRequestMerge implements PullRequestMerge {
  constructor(private readonly bases: (deadlineMs: number) => BaseBranchSource, private readonly now: () => number = Date.now) {}

  async conflictingFiles(input: PullRequestComparisonInput): Promise<PullRequestComparison> {
    if (input.numbers.length === 0) return { compared: [], complete: true };
    const base = await this.bases(this.remainingMs(input.deadline)).fetch(input);
    if (base.kind !== "fetched") throw new Error("Base branch unavailable");
    const remote = base.ref.slice(REMOTE_REF_PREFIX.length, -(input.baseBranch.length + 1));
    const heads = await fetchPullRequestHeads({ checkoutRoot: input.checkoutRoot, remote, numbers: input.numbers, remainingMs: () => this.remainingMs(input.deadline) });
    const snapshot = await workSnapshot(input.path);
    if (!snapshot) throw new Error("Work tree unavailable");
    return this.compare({ path: input.path, base: base.sha, work: snapshot.commit, deadline: input.deadline }, input.numbers, heads);
  }

  private async compare(sides: Sides, numbers: number[], heads: Map<number, string>): Promise<PullRequestComparison> {
    const compared: PullRequestComparison["compared"] = [];
    for (const number of numbers) {
      if (this.now() >= sides.deadline) break;
      const head = heads.get(number);
      const files = head ? await this.workOnlyConflicts(sides, head) : null;
      if (files) compared.push({ number, files });
    }
    return { compared, complete: compared.length === numbers.length };
  }

  private async workOnlyConflicts(sides: Sides, head: string) {
    const withBase = await calculateMerge({ path: sides.path, commit: sides.base, baseSha: head, timeoutMs: Math.max(1, sides.deadline - this.now()) });
    const withWork = await calculateMerge({ path: sides.path, commit: sides.work, baseSha: head, timeoutMs: Math.max(1, sides.deadline - this.now()) });
    if (withBase.kind === "unavailable" || withWork.kind === "unavailable") return null;
    const baseFiles = new Set(withBase.kind === "conflict" ? withBase.files : []);
    return (withWork.kind === "conflict" ? withWork.files : []).filter((file) => !baseFiles.has(file));
  }

  private remainingMs(deadline: number) {
    const remaining = deadline - this.now();
    if (remaining <= 0) throw new Error("Pull request check deadline reached");
    return remaining;
  }
}
