export interface BranchOriginReader {
  defaultBase(input: { checkoutRoot: string; branch: string }): Promise<string | null>;
  isValidBranchName(input: { checkoutRoot: string; name: string }): Promise<boolean>;
}
