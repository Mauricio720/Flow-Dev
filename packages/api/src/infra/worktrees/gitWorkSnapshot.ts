import { copyFile, mkdtemp, rm, stat, utimes } from "node:fs/promises";
import { tmpdir } from "node:os";
import { isAbsolute, join, resolve } from "node:path";
import { runGit } from "../terminal/gitCommands";

const TEMP_PREFIX = "flow-base-snapshot-";
const LOCALE = { LC_ALL: "C" };

export const FLOW_DEV_IDENTITY = { GIT_AUTHOR_NAME: "Flow Dev", GIT_AUTHOR_EMAIL: "flow-dev@localhost", GIT_COMMITTER_NAME: "Flow Dev", GIT_COMMITTER_EMAIL: "flow-dev@localhost" };

export type IndexEnv = Record<string, string>;

export async function withTemporaryIndex<T>(path: string, run: (env: IndexEnv) => Promise<T>): Promise<T | null> {
  const indexPath = await runGit(path, ["rev-parse", "--git-path", "index"], undefined, LOCALE);
  if (!indexPath.ok) return null;
  const directory = await mkdtemp(join(tmpdir(), TEMP_PREFIX));
  try {
    const temporaryIndex = join(directory, "index");
    await copyIndex(resolveGitPath(path, indexPath.stdout.trim()), temporaryIndex);
    return await run({ ...LOCALE, GIT_INDEX_FILE: temporaryIndex });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

export async function stageAll(path: string, env: IndexEnv) {
  if (!(await runGit(path, ["add", "-A"], undefined, env)).ok) return null;
  const tree = await runGit(path, ["write-tree"], undefined, env);
  return tree.ok ? tree.stdout.trim() : null;
}

export function workTree(path: string) {
  return withTemporaryIndex(path, (env) => stageAll(path, env));
}

export async function workSnapshot(path: string): Promise<{ head: string; commit: string; tree: string } | null> {
  const head = await runGit(path, ["rev-parse", "--verify", "HEAD"], undefined, LOCALE);
  const tree = head.ok ? await workTree(path) : null;
  if (!tree) return null;
  const commit = await runGit(path, ["commit-tree", tree, "-p", head.stdout.trim(), "-m", "Flow Dev temporary work snapshot"], undefined, { ...LOCALE, ...FLOW_DEV_IDENTITY });
  return commit.ok ? { head: head.stdout.trim(), commit: commit.stdout.trim(), tree } : null;
}

async function copyIndex(index: string, copy: string) {
  const original = await stat(index).catch(() => null);
  if (!original) return;
  await copyFile(index, copy);
  await utimes(copy, original.atime, original.mtime);
}

function resolveGitPath(path: string, value: string) {
  return isAbsolute(value) ? value : resolve(path, value);
}
