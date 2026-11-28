import type { CheckoutBranchPlan, CheckoutBranchPreparer, CheckoutBranchResult } from "../../application/worktrees/checkoutBranchPreparer";
import { runGit } from "../terminal/gitCommands";

export class GitCheckoutBranchPreparer implements CheckoutBranchPreparer {
  async inspect(input: { path: string; branch: string }): Promise<CheckoutBranchPlan> {
    const current = await runGit(input.path, ["symbolic-ref", "--quiet", "--short", "HEAD"]);
    const currentBranch = current.ok ? current.stdout.trim() : null;
    if (currentBranch === input.branch) return { kind: "already_on_branch" };
    if ((await runGit(input.path, ["show-ref", "--verify", "--quiet", `refs/heads/${input.branch}`])).ok) return { kind: "branch_exists" };
    return { kind: "create", from: currentBranch };
  }

  async prepare(input: { path: string; branch: string }): Promise<CheckoutBranchResult> {
    const plan = await this.inspect(input);
    if (plan.kind === "already_on_branch") return { kind: "ready", created: false };
    if (plan.kind === "branch_exists") return plan;
    const switched = await runGit(input.path, ["switch", "-c", input.branch]);
    if (!switched.ok) return { kind: "failed" };
    if (plan.from && !(await runGit(input.path, ["config", `branch.${input.branch}.flowbase`, plan.from])).ok) return { kind: "origin_unrecorded" };
    return { kind: "ready", created: true };
  }
}
