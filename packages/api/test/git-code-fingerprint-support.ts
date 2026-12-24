import { execFileSync } from "node:child_process";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export async function createFingerprintRepository(register: (root: string) => void, committed = true) {
  const root = await mkdtemp(join(tmpdir(), "git-code-fingerprint-"));
  register(root);
  const git = (args: string[]) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
  git(["init", "-q", "-b", "main"]);
  git(["config", "user.email", "test@example.com"]);
  git(["config", "user.name", "Test"]);
  await writeFile(join(root, "src.ts"), "export const value = 1;\n");
  await writeFile(join(root, ".gitignore"), "ignored.txt\n");
  if (committed) { git(["add", "-A"]); git(["commit", "-q", "-m", "init"]); }
  return root;
}

export function indexLargeExcludedPaths(root: string) {
  const git = (args: string[], input?: string) => execFileSync("git", args, { cwd: root, input, encoding: "utf8" });
  const objectId = git(["hash-object", "-w", "--stdin"], "indexed\n").trim();
  const paths = Array.from({ length: 15_000 }, (_value, index) => {
    const name = `${String(index).padStart(5, "0")}-${"long-file-path-".repeat(5)}`;
    return index % 3 === 0 ? `docs/${name}.ts` : index % 3 === 1 ? `.flow-spec/${name}.txt` : `src/${name}.md`;
  });
  git(["update-index", "--index-info"], paths.map((path) => `100644 ${objectId}\t${path}\n`).join(""));
  git(["update-index", "--skip-worktree", "--stdin"], `${paths.join("\n")}\n`);
  return paths.reduce((total, path) => total + Buffer.byteLength(path) + 1, 0);
}
