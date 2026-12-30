import type { BaseBranchSource, FetchedBase } from "../../application/worktrees/baseBranchSource";
import type { RemoteBranchReader, RemoteFailure } from "../../application/worktrees/remoteBranch";
import { runGit } from "../terminal/gitCommands";
import { GitRemoteBranchReader } from "./gitRemoteBranchReader";

const FETCH_DEADLINE_MS = 30_000;
const LOOKUP_LIMIT_MS = 10_000;
const LOCALE = { LC_ALL: "C" };

export class GitBaseBranchSource implements BaseBranchSource {
  constructor(private readonly deadlineMs = FETCH_DEADLINE_MS, private readonly readerFactory = (lookupMs: number, fetchMs: number): RemoteBranchReader => new GitRemoteBranchReader(lookupMs, fetchMs)) {}

  async fetch(input: { checkoutRoot: string; repository: string; baseBranch: string }): Promise<FetchedBase> {
    const deadline = Date.now() + this.deadlineMs;
    let lastFailure: RemoteFailure = "git_failed";
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const remaining = deadline - Date.now();
      if (remaining <= 0) return { kind: "unavailable", reason: "timeout" };
      const reader = this.readerFactory(Math.min(LOOKUP_LIMIT_MS, remaining), remaining);
      const result = await this.fetchOnce(reader, input, deadline);
      if (result.kind !== "unavailable") return result;
      lastFailure = result.reason;
    }
    return { kind: "unavailable", reason: Date.now() >= deadline ? "timeout" : lastFailure };
  }

  private async fetchOnce(reader: RemoteBranchReader, input: { checkoutRoot: string; repository: string; baseBranch: string }, deadline: number): Promise<FetchedBase> {
    const lookup = await reader.lookup({ checkoutRoot: input.checkoutRoot, repository: input.repository, branch: input.baseBranch });
    if (lookup.kind === "missing") return { kind: "missing" };
    if (lookup.kind === "unavailable") return lookup;
    const remaining = deadline - Date.now();
    if (remaining <= 0) return { kind: "unavailable", reason: "timeout" };
    const fetched = await reader.fetch({ checkoutRoot: input.checkoutRoot, remote: lookup.remote, branch: input.baseBranch });
    if (fetched.kind === "unavailable") return fetched;
    const revision = await runGit(input.checkoutRoot, ["rev-parse", "--verify", `${fetched.ref}^{commit}`], remaining, LOCALE);
    return revision.ok ? { kind: "fetched", ref: fetched.ref, sha: revision.stdout.trim() } : { kind: "unavailable", reason: "git_failed" };
  }
}
