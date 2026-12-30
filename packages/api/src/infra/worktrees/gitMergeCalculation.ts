import { runGit } from "../terminal/gitCommands";

export type MergeCalculation = { kind: "mergeable"; tree: string } | { kind: "conflict"; tree: string; files: string[] } | { kind: "unavailable" };

type MergeInput = { path: string; commit: string; baseSha: string; timeoutMs?: number };

const OBJECT_ID = /^[0-9a-f]{40,64}$/;
const MERGE_TIMEOUT_MS = 10_000;

export async function calculateMerge({ path, commit, baseSha, timeoutMs = MERGE_TIMEOUT_MS }: MergeInput): Promise<MergeCalculation> {
  const result = await runGit(path, ["merge-tree", "--write-tree", "--name-only", "-z", commit, baseSha], timeoutMs, { LC_ALL: "C" });
  if (result.ok) return parseMerge(result.stdout, false);
  if (result.exitCode === 1 && result.stdout) return parseMerge(result.stdout, true);
  return { kind: "unavailable" };
}

function parseMerge(output: string, conflicted: boolean): MergeCalculation {
  const [tree, ...fields] = output.split("\0");
  if (!tree || !OBJECT_ID.test(tree)) return { kind: "unavailable" };
  if (!conflicted) return { kind: "mergeable", tree };
  const files = [...new Set(fields.slice(0, fields.indexOf("")))].sort();
  return { kind: "conflict", tree, files };
}
