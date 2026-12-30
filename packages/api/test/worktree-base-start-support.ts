import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { ISSUE_BRANCH, git } from "./worktree-support";

export async function publishBase(clone: string, sourceBranch: string, commits: number) {
  const base = git(clone, ["rev-parse", "HEAD"]);
  git(clone, ["push", "-q", "origin", `${sourceBranch}:${sourceBranch}`]);
  git(clone, ["switch", "-q", "-c", "remote-base"]);
  for (let index = 0; index < commits; index += 1) {
    const filename = `remote-${index}.txt`;
    await writeFile(join(clone, filename), `remote ${index}\n`);
    git(clone, ["add", filename]);
    git(clone, ["commit", "-q", "-m", `remote ${index}`]);
  }
  if (commits) git(clone, ["push", "-q", "origin", `remote-base:${sourceBranch}`]);
  const published = git(clone, ["rev-parse", "HEAD"]);
  git(clone, ["switch", "-q", sourceBranch]);
  git(clone, ["reset", "--hard", "-q", base]);
  git(clone, ["branch", "-q", "-D", "remote-base"]);
  return published;
}

export async function publishIssueBranch(clone: string) {
  const sourceBranch = git(clone, ["branch", "--show-current"]);
  git(clone, ["switch", "-q", "-c", "elsewhere"]);
  await writeFile(join(clone, "issue-branch.txt"), "published issue branch\n");
  git(clone, ["add", "issue-branch.txt"]);
  git(clone, ["commit", "-q", "-m", "issue branch"]);
  const sha = git(clone, ["rev-parse", "HEAD"]);
  git(clone, ["push", "-q", "origin", `elsewhere:${ISSUE_BRANCH}`]);
  git(clone, ["switch", "-q", sourceBranch]);
  git(clone, ["branch", "-q", "-D", "elsewhere"]);
  return sha;
}
