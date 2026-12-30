import { lstat, rm, rmdir } from "node:fs/promises";
import { basename, join } from "node:path";
import { runGit, runGitListing } from "../terminal/gitCommands";
import { ancestorsOf } from "./gitIgnoredCollision";
import { keepInAttempt, pathChunks, type Attempt } from "./gitRestoreAttempt";
import { withTemporaryIndex, type IndexEnv } from "./gitWorkSnapshot";

const DELETED_STATUS = "D";
const IGNORE_RULES_FILE = ".gitignore";
const MISSING_PATH_CODES = ["ENOENT", "ENOTDIR"];

export async function writeTarget(path: string, trees: { current: string; target: string; incoming: string }) {
  const diff = await runGitListing(path, ["diff-tree", "-r", "--no-renames", "--name-status", "-z", trees.current, trees.target]);
  if (!diff.ok) return false;
  const fields = diff.stdout.split("\0").filter(Boolean);
  const changes = Array.from({ length: fields.length / 2 }, (_, index) => ({ status: fields[index * 2]!, file: fields[index * 2 + 1]! }));
  const written = changes.filter(({ status }) => status !== DELETED_STATUS).map(({ file }) => file);
  if (!(await checkoutFiles(path, trees.target, written))) return false;
  const absent = changes.filter(({ status }) => status === DELETED_STATUS).map(({ file }) => file);
  return (await removeIncoming(path, absent, trees.incoming)) && removeCreatedRules(path, absent);
}

export async function removeCreated(input: { path: string; id: string; attempt: Attempt }, target: string) {
  const listed = await withTemporaryIndex(input.path, (env) => untrackedAgainst(input.path, target, env));
  if (!listed) return false;
  const files = listed.filter((file) => !file.endsWith("/"));
  if (files.length === 0) return true;
  if (!(await keepInAttempt(input, files))) return false;
  for (const file of files) await removeFile(input.path, file);
  return true;
}

async function removeIncoming(path: string, absent: string[], incoming: string) {
  if (absent.length === 0 || !incoming) return true;
  const listed = await runGitListing(path, ["ls-tree", "-r", "--name-only", "-z", incoming]);
  if (!listed.ok) return false;
  const brought = new Set(listed.stdout.split("\0"));
  for (const file of absent.filter((candidate) => brought.has(candidate))) await removeFile(path, file);
  return true;
}

async function removeCreatedRules(path: string, absent: string[]) {
  for (const file of absent.filter((candidate) => basename(candidate) === IGNORE_RULES_FILE)) {
    if (!(await isRemovable(path, file))) continue;
    if (!(await runGit(path, ["check-ignore", "-q", "--", file])).ok) await rm(join(path, file), { force: true });
  }
  return true;
}

async function checkoutFiles(path: string, tree: string, files: string[]) {
  if (files.length === 0) return true;
  const written = await withTemporaryIndex(path, async (env) => {
    if (!(await runGit(path, ["read-tree", tree], undefined, env)).ok) return false;
    for (const chunk of pathChunks(files)) {
      if (!(await runGit(path, ["checkout-index", "-f", "--", ...chunk], undefined, env)).ok) return false;
    }
    return true;
  });
  return written === true;
}

async function untrackedAgainst(path: string, tree: string, env: IndexEnv) {
  if (!(await runGit(path, ["read-tree", tree], undefined, env)).ok) return null;
  const others = await runGitListing(path, ["ls-files", "--others", "--exclude-standard", "-z"], env);
  return others.ok ? others.stdout.split("\0").filter(Boolean) : null;
}

async function removeFile(root: string, file: string) {
  if (!(await isRemovable(root, file))) return;
  await rm(join(root, file), { force: true });
  for (const folder of ancestorsOf(file).reverse()) {
    const removed = await rmdir(join(root, folder)).then(() => true, () => false);
    if (!removed) return;
  }
}

async function isRemovable(root: string, file: string) {
  for (const folder of ancestorsOf(file)) {
    if (!(await statOf(join(root, folder)))?.isDirectory()) return false;
  }
  return !(await statOf(join(root, file)))?.isDirectory();
}

function statOf(path: string) {
  return lstat(path).catch((error: NodeJS.ErrnoException) => {
    if (MISSING_PATH_CODES.includes(error.code ?? "")) return null;
    throw error;
  });
}
