import type { RemoteFailure } from "./remoteBranch";

export type FetchedBase = { kind: "fetched"; ref: string; sha: string } | { kind: "missing" } | { kind: "unavailable"; reason: RemoteFailure };

export interface BaseBranchSource {
  fetch(input: { checkoutRoot: string; repository: string; baseBranch: string }): Promise<FetchedBase>;
}
