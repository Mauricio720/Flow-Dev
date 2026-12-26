import type { CheckoutBranchPreparer } from "../../worktrees/checkoutBranchPreparer";
import type { BranchOriginReader } from "../../worktrees/branchOrigin";
import { baseBranchProblem } from "./publicationBaseRules";
import type { StageTask } from "./publicationStageLoader";
import { TaskError } from "../tasks/taskErrors";

export async function requireValidBase(input: { baseBranch: string; branch: string; checkoutRoot: string | null; origins: Pick<BranchOriginReader, "isValidBranchName"> }) {
  const formProblem = baseBranchProblem({ baseBranch: input.baseBranch, branch: input.branch });
  if (formProblem) throw new TaskError("publication_base_invalid", { baseBranch: formProblem });
  if (!input.checkoutRoot) throw new TaskError("checkout_missing");
  if (!(await input.origins.isValidBranchName({ checkoutRoot: input.checkoutRoot, name: input.baseBranch }))) throw new TaskError("publication_base_invalid", { baseBranch: "Informe uma branch válida para a base do PR." });
}

export async function checkPublicationStart(input: { task: StageTask; branch: string; baseBranch: string; origins: BranchOriginReader; branches: CheckoutBranchPreparer; hasActiveSessionAtPath: (path: string) => Promise<boolean> }) {
  await requireValidBase({ baseBranch: input.baseBranch, branch: input.branch, checkoutRoot: input.task.checkoutRoot, origins: input.origins });
  if (input.task.mode !== "checkout" || !input.task.checkoutPath) return { branchCreated: false };
  if (await input.hasActiveSessionAtPath(input.task.checkoutPath)) throw new TaskError("publication_folder_busy");
  const plan = await input.branches.inspect({ path: input.task.checkoutPath, branch: input.branch });
  if (plan.kind === "branch_exists") throw new TaskError("publication_branch_exists");
  if (plan.kind === "already_on_branch") return { branchCreated: false };
  const prepared = await input.branches.prepare({ path: input.task.checkoutPath, branch: input.branch });
  if (prepared.kind === "branch_exists") throw new TaskError("publication_branch_exists");
  if (prepared.kind === "origin_unrecorded") throw new TaskError("publication_origin_unrecorded");
  if (prepared.kind === "failed") throw new TaskError("publication_branch_failed");
  return { branchCreated: prepared.created };
}
