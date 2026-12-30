import { execFileSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { PROJECT_REMOTE } from "./terminal-support";

export function gitIn(cwd: string, args: string[]) {
  return execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
}

export async function publishableClone(clone: string) {
  gitIn(clone, ["config", "user.email", "flow@test.local"]);
  gitIn(clone, ["config", "user.name", "Flow Test"]);
  await writeFile(join(clone, ".gitignore"), ".flow-spec/\n");
  gitIn(clone, ["add", "-A"]);
  gitIn(clone, ["commit", "-q", "-m", "base"]);
  const github = join(dirname(clone), "github.git");
  gitIn(dirname(clone), ["init", "--bare", "-q", github]);
  gitIn(clone, ["config", `url.${github}.insteadOf`, PROJECT_REMOTE]);
  gitIn(clone, ["push", "-q", github, "HEAD:refs/heads/development"]);
}

export function worktreeOf(clone: string) {
  return join(dirname(clone), "shop-worktrees", "issue-41");
}
