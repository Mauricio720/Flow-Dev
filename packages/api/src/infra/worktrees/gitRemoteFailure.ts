import type { GitResult } from "../terminal/gitCommands";
import type { RemoteFailure } from "../../application/worktrees/remoteBranch";

export function gitRemoteFailure(result: Extract<GitResult, { ok: false }>): RemoteFailure {
  if (result.timedOut) return "timeout";
  const stderr = result.stderr.toLowerCase();
  if (/could not resolve host|network is unreachable|connection timed out|failed to connect|connection refused|no route to host/.test(stderr)) return "no_network";
  if (/authentication failed|permission denied|returned error: 40[13]|could not read username|repository not found/.test(stderr)) return "no_permission";
  return "git_failed";
}
