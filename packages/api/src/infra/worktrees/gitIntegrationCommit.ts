import { runGit } from "../terminal/gitCommands";
import { calculateMerge } from "./gitMergeCalculation";
import { FLOW_DEV_IDENTITY } from "./gitWorkSnapshot";

const IDENTITY_ROLES = ["GIT_AUTHOR_IDENT", "GIT_COMMITTER_IDENT"];

type IntegrationCommitInput = { path: string; head: string; baseSha: string; resolvedTree: string; message: string };

export async function integrationCommit(input: IntegrationCommitInput) {
  const { path, head, baseSha } = input;
  if ((await runGit(path, ["merge-base", "--is-ancestor", head, baseSha])).ok) return baseSha;
  const committed = await calculateMerge({ path, commit: head, baseSha });
  if (committed.kind === "unavailable") return null;
  const tree = committed.kind === "mergeable" ? committed.tree : input.resolvedTree;
  const commit = await runGit(path, ["commit-tree", tree, "-p", head, "-p", baseSha, "-m", input.message], undefined, await commitIdentity(path));
  return commit.ok ? commit.stdout.trim() : null;
}

async function commitIdentity(path: string) {
  for (const role of IDENTITY_ROLES) {
    const configured = await runGit(path, ["-c", "user.useConfigOnly=true", "var", role]);
    if (!configured.ok) return FLOW_DEV_IDENTITY;
  }
  return {};
}
