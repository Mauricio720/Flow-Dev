import { writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { git, githubOf, type WorktreeWorld } from "./worktree-support";

export async function publishPullRequest(world: WorktreeWorld, { number, path }: { number: number; path: string }) {
  const other = join(dirname(world.clone), `pr-${crypto.randomUUID()}`);
  git(dirname(world.clone), ["clone", "-q", githubOf(world.clone), other]);
  git(other, ["config", "user.email", "flow@test.local"]);
  git(other, ["config", "user.name", "Flow Test"]);
  await writeFile(join(other, path), "export const value = 'other';\n");
  git(other, ["add", path]);
  git(other, ["commit", "-qm", "outro trabalho"]);
  git(other, ["push", "-q", "origin", `HEAD:refs/pull/${number}/head`]);
}
