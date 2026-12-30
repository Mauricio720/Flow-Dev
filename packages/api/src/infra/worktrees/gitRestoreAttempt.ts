import { runGit } from "../terminal/gitCommands";
import { integrationRef, saveIntegrationRef } from "./gitIntegrationRefs";
import { FLOW_DEV_IDENTITY, withTemporaryIndex, workTree, type IndexEnv } from "./gitWorkSnapshot";

const PATHS_PER_COMMAND = 200;

export type Attempt = { commit: string; tree: string };

export async function saveAttempt(input: { path: string; branch: string; id: string }): Promise<Attempt | null> {
  const tree = await workTree(input.path);
  if (!tree) return null;
  const parents: string[] = [];
  for (const revision of ["HEAD", `refs/heads/${input.branch}`, integrationRef(input.id, "tentativa")]) {
    const found = await runGit(input.path, ["rev-parse", "--verify", "--quiet", `${revision}^{commit}`]);
    if (found.ok) parents.push(found.stdout.trim());
  }
  return recordAttempt({ ...input, tree, parents: [...new Set(parents)] });
}

export async function keepInAttempt(input: { path: string; id: string; attempt: Attempt }, files: string[]) {
  const { path, attempt } = input;
  const tree = await withTemporaryIndex(path, (env) => addIgnoringRules(path, { tree: attempt.tree, files }, env));
  if (!tree) return false;
  if (tree === attempt.tree) return true;
  return Boolean(await recordAttempt({ path, id: input.id, tree, parents: [attempt.commit] }));
}

export function pathChunks(files: string[]) {
  const count = Math.ceil(files.length / PATHS_PER_COMMAND);
  return Array.from({ length: count }, (_, index) => files.slice(index * PATHS_PER_COMMAND, (index + 1) * PATHS_PER_COMMAND));
}

async function addIgnoringRules(path: string, input: { tree: string; files: string[] }, env: IndexEnv) {
  if (!(await runGit(path, ["read-tree", input.tree], undefined, env)).ok) return null;
  for (const chunk of pathChunks(input.files)) {
    if (!(await runGit(path, ["--literal-pathspecs", "add", "-f", "--", ...chunk], undefined, env)).ok) return null;
  }
  const written = await runGit(path, ["write-tree"], undefined, env);
  return written.ok ? written.stdout.trim() : null;
}

async function recordAttempt(input: { path: string; id: string; tree: string; parents: string[] }) {
  const parents = input.parents.flatMap((parent) => ["-p", parent]);
  const commit = await runGit(input.path, ["commit-tree", input.tree, ...parents, "-m", "Flow Dev discarded integration attempt"], undefined, FLOW_DEV_IDENTITY);
  if (!commit.ok) return null;
  const saved = await saveIntegrationRef({ path: input.path, id: input.id, name: "tentativa", commit: commit.stdout.trim() });
  return saved ? { commit: commit.stdout.trim(), tree: input.tree } : null;
}
