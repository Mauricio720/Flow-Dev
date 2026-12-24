import { copyFile, mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { isAbsolute, join, resolve } from "node:path";
import type { CodeFingerprintReader } from "../../application/worktrees/codeFingerprint";
import { runGit } from "../terminal/gitCommands";

const TEMP_PREFIX = "flow-code-tree-";
const EXCLUDED_PATHS = ["docs/**", ".flow-spec/**", "**/*.md"];
const REMOVE_PATHS = EXCLUDED_PATHS.map((path) => `:(glob)${path}`);

function resultPath(folder: string, path: string) {
  return isAbsolute(path) ? path : resolve(folder, path);
}

export class GitCodeFingerprint implements CodeFingerprintReader {
  async read(folder: string): Promise<string | null> {
    const gitPath = await runGit(folder, ["rev-parse", "--git-path", "index"]);
    if (!gitPath.ok) return null;
    const realIndex = resultPath(folder, gitPath.stdout.trim());
    const temporaryDirectory = await mkdtemp(join(tmpdir(), TEMP_PREFIX));
    try {
      return await this.readTree(folder, realIndex, temporaryDirectory);
    } finally {
      await rm(temporaryDirectory, { recursive: true, force: true });
    }
  }

  private async readTree(folder: string, realIndex: string, temporaryDirectory: string) {
    const temporaryIndex = join(temporaryDirectory, "index");
    if (await stat(realIndex).then(() => true, () => false)) await copyFile(realIndex, temporaryIndex);
    const env = { GIT_INDEX_FILE: temporaryIndex };
    const added = await runGit(folder, ["add", "-A"], undefined, env);
    if (!added.ok) return null;
    const removed = await runGit(folder, ["rm", "-r", "--cached", "--quiet", "--ignore-unmatch", "-f", "--", ...REMOVE_PATHS], undefined, env);
    if (!removed.ok) return null;
    const tree = await runGit(folder, ["write-tree"], undefined, env);
    return tree.ok ? tree.stdout.trim() : null;
  }
}
