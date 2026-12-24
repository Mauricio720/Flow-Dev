import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
export function git(directory: string, ...args: string[]) {
  return execFileSync("git", args, { cwd: directory, encoding: "utf8" }).trim();
}
export async function rewriteRemoteBranch(world: { root: string; bare: string; checkoutRoot: string }) {
  await writeFile(join(world.checkoutRoot, "rewritten.txt"), "new remote history\n");
  git(world.checkoutRoot, "add", "rewritten.txt");
  git(world.checkoutRoot, "commit", "-q", "-m", "rewritten remote history");
  const rewritten = git(world.checkoutRoot, "rev-parse", "HEAD");
  git(world.checkoutRoot, "push", "-q", world.bare, "main");
  git(world.root, `--git-dir=${world.bare}`, "update-ref", "refs/heads/flow/issue-41", rewritten);
  return rewritten;
}
export async function remoteRepository() {
  const root = await mkdtemp(join(tmpdir(), "remote-branch-"));
  const bare = join(root, "github.git");
  const checkoutRoot = join(root, "checkout");
  await mkdir(checkoutRoot);
  git(root, "init", "--bare", "-q", bare);
  git(checkoutRoot, "init", "-q");
  git(checkoutRoot, "config", "user.name", "Flow Test");
  git(checkoutRoot, "config", "user.email", "flow@test.invalid");
  await writeFile(join(checkoutRoot, "README.md"), "base\n");
  git(checkoutRoot, "add", "README.md");
  git(checkoutRoot, "commit", "-q", "-m", "base");
  git(checkoutRoot, "branch", "-M", "main");
  git(checkoutRoot, "remote", "add", "origin", "https://github.com/acme/other.git");
  git(checkoutRoot, "remote", "add", "upstream", "https://github.com/acme/shop.git");
  git(checkoutRoot, "config", "url." + bare + ".insteadOf", "https://github.com/acme/shop.git");
  git(checkoutRoot, "push", "-q", bare, "main");
  git(checkoutRoot, "switch", "-q", "-c", "flow/issue-41");
  await writeFile(join(checkoutRoot, "feature.txt"), "remote branch\n");
  git(checkoutRoot, "add", "feature.txt");
  git(checkoutRoot, "commit", "-q", "-m", "feature");
  await writeFile(join(checkoutRoot, "second.txt"), "second remote commit\n");
  git(checkoutRoot, "add", "second.txt");
  git(checkoutRoot, "commit", "-q", "-m", "second feature commit");
  git(checkoutRoot, "push", "-q", bare, "flow/issue-41");
  git(checkoutRoot, "switch", "-q", "main");
  git(checkoutRoot, "branch", "-D", "flow/issue-41");
  await rm(join(checkoutRoot, ".git", "refs", "remotes"), { recursive: true, force: true });
  return { root, bare, checkoutRoot, cleanup: () => rm(root, { recursive: true, force: true }) };
}
