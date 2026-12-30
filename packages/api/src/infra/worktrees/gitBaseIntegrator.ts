import type { BaseBegin, BaseCheck, BaseTarget, IntegrationRef } from "../../application/worktrees/baseIntegrator";
import type { BaseBranchSource } from "../../application/worktrees/baseBranchSource";
import { runGit } from "../terminal/gitCommands";
import { workSnapshot } from "./gitWorkSnapshot";
import { calculateMerge } from "./gitMergeCalculation";
import { applyTree } from "./gitTreeApplication";
import { integrationCommit } from "./gitIntegrationCommit";
import { discardIntegrationRefs, integrationRef } from "./gitIntegrationRefs";
import { isCurrentBranch, restoreWork } from "./gitWorkRestoration";
import { completeResolution } from "./gitResolutionCheck";

const APPLY_ATTEMPTS = 2;

type BeginAttempt = { target: BaseTarget & { id: string }; baseSha: string; beforeApply?: () => Promise<void> };

export class GitBaseIntegrator {
  constructor(private readonly bases: BaseBranchSource, private readonly beforeApply?: () => Promise<void>) {}

  async check(input: BaseTarget): Promise<BaseCheck> {
    const base = await this.bases.fetch({ checkoutRoot: input.checkoutRoot, repository: input.repository, baseBranch: input.baseBranch });
    if (base.kind !== "fetched") return base.kind === "missing" ? { kind: "unavailable", reason: "git_failed" } : base;
    const snapshot = await workSnapshot(input.path);
    if (!snapshot) return { kind: "unavailable", reason: "git_failed" };
    if ((await runGit(input.path, ["merge-base", "--is-ancestor", base.sha, snapshot.head])).ok) return { kind: "current", baseSha: base.sha };
    const merge = await calculateMerge({ path: input.path, commit: snapshot.commit, baseSha: base.sha });
    if (merge.kind === "unavailable") return { kind: "unavailable", reason: "git_failed" };
    if (merge.kind === "conflict") return { kind: "conflict", baseSha: base.sha, files: merge.files };
    return { kind: "mergeable", baseSha: base.sha };
  }

  async begin(input: BaseTarget & { id: string }): Promise<BaseBegin> {
    const base = await this.bases.fetch({ checkoutRoot: input.checkoutRoot, repository: input.repository, baseBranch: input.baseBranch });
    if (base.kind !== "fetched") return base.kind === "missing" ? { kind: "unavailable", reason: "git_failed" } : base;
    for (let attempt = 0; attempt < APPLY_ATTEMPTS; attempt += 1) {
      const outcome = await attemptBegin({ target: input, baseSha: base.sha, beforeApply: this.beforeApply });
      if (outcome !== "changed") return outcome;
    }
    return { kind: "refused", reason: "A pasta do trabalho mudou durante as duas tentativas de integração." };
  }

  restore(input: IntegrationRef) {
    return restoreWork({ ...input, incoming: input.baseSha });
  }

  complete(input: IntegrationRef) {
    return completeResolution(input);
  }

  async discard(input: { checkoutRoot: string; ids: string[] }) {
    await discardIntegrationRefs(input.checkoutRoot, input.ids);
  }
}

async function attemptBegin({ target, baseSha, beforeApply }: BeginAttempt): Promise<BaseBegin | "changed"> {
  const snapshot = await workSnapshot(target.path);
  if (!snapshot || !(await isCurrentBranch(target.path, target.branch))) return { kind: "refused", reason: "A branch ou a pasta do trabalho não pode ser conferida." };
  const merge = await calculateMerge({ path: target.path, commit: snapshot.commit, baseSha });
  if (merge.kind === "unavailable") return { kind: "unavailable", reason: "git_failed" };
  const conflict = merge.kind === "conflict" ? merge : null;
  const branchTarget = conflict ? null : await integrationCommit({ path: target.path, head: snapshot.head, baseSha, resolvedTree: merge.tree, message: "Integrate base branch" });
  if (!conflict && !branchTarget) return { kind: "refused", reason: "Não foi possível registrar a integração da base." };
  const failure = conflict ? `Não foi possível aplicar conflitos em ${conflict.files.join(", ")}.` : "Não foi possível aplicar a árvore integrada.";
  const applied = await applyTree({ path: target.path, branch: target.branch, id: target.id, mergedTree: merge.tree, branchTarget, snapshot, failure, beforeApply });
  if (applied.kind !== "applied") return applied.kind === "changed" ? "changed" : applied;
  const done = { baseSha, backupRef: integrationRef(target.id, "antes"), mergedTree: merge.tree };
  return conflict ? { ...done, kind: "conflict", files: conflict.files } : { ...done, kind: "integrated" };
}
