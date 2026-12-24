export type BaseUpdateInput = { checkoutRoot: string; path: string; branch: string; repository: string };
export type BaseUpdate = "updated" | "current" | "skipped";

export interface BaseBranchUpdater {
  update(input: BaseUpdateInput): Promise<BaseUpdate>;
}
