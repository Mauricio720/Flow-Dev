import { matchesRepository } from "../../application/services/projects/localCheckoutRules";
import type { RemoteBranchReader, RemoteFailure, RemoteLookup } from "../../application/worktrees/remoteBranch";
import { runGit } from "../terminal/gitCommands";
import { gitRemoteFailure } from "./gitRemoteFailure";

const LOOKUP_TIMEOUT_MS = 10_000;
const FETCH_TIMEOUT_MS = 60_000;
const REMOTE_URL = /^remote\.(.+)\.url (.+)$/;
const LOCALE = { LC_ALL: "C" };

export class GitRemoteBranchReader implements RemoteBranchReader {
  constructor(private readonly lookupTimeoutMs = LOOKUP_TIMEOUT_MS, private readonly fetchTimeoutMs = FETCH_TIMEOUT_MS) {}

  async lookup(input: { checkoutRoot: string; repository: string; branch: string }): Promise<RemoteLookup> {
    const deadline = Date.now() + this.lookupTimeoutMs;
    const configured = await runGit(input.checkoutRoot, ["config", "--get-regexp", "^remote\\..*\\.url$"], this.lookupTimeoutMs, LOCALE);
    if (!configured.ok) return { kind: "unavailable", reason: gitRemoteFailure(configured) };
    const remote = configured.stdout.split("\n").map((line) => REMOTE_URL.exec(line)).find((match) => match && matchesRepository([match[2]!], input.repository))?.[1];
    if (!remote) return { kind: "unavailable", reason: "git_failed" };
    const remaining = deadline - Date.now();
    if (remaining <= 0) return { kind: "unavailable", reason: "timeout" };
    const result = await runGit(input.checkoutRoot, ["ls-remote", "--exit-code", "--heads", remote, `refs/heads/${input.branch}`], remaining, LOCALE);
    if (result.ok) return { kind: result.stdout.trim() ? "found" : "missing", remote };
    if (!result.timedOut && result.exitCode === 2 && !result.stderr) return { kind: "missing", remote };
    return { kind: "unavailable", reason: gitRemoteFailure(result) };
  }

  async fetch(input: { checkoutRoot: string; remote: string; branch: string }): Promise<{ kind: "fetched"; ref: string } | { kind: "unavailable"; reason: RemoteFailure }> {
    const ref = `refs/remotes/${input.remote}/${input.branch}`;
    const fetched = await runGit(input.checkoutRoot, ["fetch", input.remote, `+refs/heads/${input.branch}:${ref}`], this.fetchTimeoutMs, LOCALE);
    return fetched.ok ? { kind: "fetched", ref } : { kind: "unavailable", reason: gitRemoteFailure(fetched) };
  }
}
