export type RemoteFailure = "no_network" | "no_permission" | "timeout" | "git_failed";
export type RemoteLookup = { kind: "found"; remote: string } | { kind: "missing"; remote: string } | { kind: "unavailable"; reason: RemoteFailure };

export interface RemoteBranchReader {
  lookup(input: { checkoutRoot: string; repository: string; branch: string }): Promise<RemoteLookup>;
  fetch(input: { checkoutRoot: string; remote: string; branch: string }): Promise<{ kind: "fetched"; ref: string } | { kind: "unavailable"; reason: RemoteFailure }>;
}
