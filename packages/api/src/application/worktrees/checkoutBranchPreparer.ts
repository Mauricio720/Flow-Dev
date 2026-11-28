export type CheckoutBranchPlan = { kind: "already_on_branch" } | { kind: "create"; from: string | null } | { kind: "branch_exists" };
export type CheckoutBranchResult = { kind: "ready"; created: boolean } | { kind: "branch_exists" } | { kind: "failed" } | { kind: "origin_unrecorded" };

export interface CheckoutBranchPreparer {
  inspect(input: { path: string; branch: string }): Promise<CheckoutBranchPlan>;
  prepare(input: { path: string; branch: string }): Promise<CheckoutBranchResult>;
}
