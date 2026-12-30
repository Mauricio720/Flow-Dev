import { runGit } from "../terminal/gitCommands";
import { integrationRef } from "./gitIntegrationRefs";
import { calculateMerge } from "./gitMergeCalculation";
import { conflictMarkerProblem } from "./gitConflictMarkers";
import { integrationCommit } from "./gitIntegrationCommit";
import { workSnapshot } from "./gitWorkSnapshot";
import type { BaseComplete, IntegrationRef } from "../../application/worktrees/baseIntegrator";

export type ResolutionResult = { kind: "resolved"; extraFiles: string[]; commit: string; oldHead: string; tree: string } | { kind: "invalid"; reason: string };

export async function checkResolution(input: { path: string; branch: string; id: string; baseSha: string; files: string[] }): Promise<ResolutionResult> {
  const original = await runGit(input.path, ["rev-parse", "--verify", `${integrationRef(input.id, "antes")}^1`]);
  const head = await runGit(input.path, ["rev-parse", "--verify", "HEAD"]);
  const branch = await runGit(input.path, ["symbolic-ref", "--quiet", "--short", "HEAD"]);
  if (!original.ok || !head.ok || !branch.ok || branch.stdout.trim() !== input.branch || head.stdout.trim() !== original.stdout.trim()) return { kind: "invalid", reason: "A sessão mudou a branch ou criou um commit. Refaça a integração." };
  const snapshot = await workSnapshot(input.path);
  if (!snapshot) return { kind: "invalid", reason: "Não foi possível conferir a resolução." };
  const unresolved = await conflictMarkerProblem(input.path, input.files);
  if (unresolved) return { kind: "invalid", reason: unresolved };
  const expected = await calculateMerge({ path: input.path, commit: integrationRef(input.id, "antes"), baseSha: input.baseSha });
  if (expected.kind === "unavailable") return { kind: "invalid", reason: "Não foi possível comparar a resolução com a base." };
  const extraFiles = await changedPaths(input, expected.tree, snapshot.tree);
  return { kind: "resolved", extraFiles, commit: snapshot.commit, oldHead: head.stdout.trim(), tree: snapshot.tree };
}

export async function completeResolution(input: IntegrationRef): Promise<BaseComplete> {
  const checked = await checkResolution(input);
  if (checked.kind === "invalid") return checked;
  const target = await integrationCommit({ path: input.path, head: checked.oldHead, baseSha: input.baseSha, resolvedTree: checked.tree, message: "Integrate resolved base conflict" });
  if (!target) return { kind: "invalid", reason: "Não foi possível registrar a integração resolvida." };
  if (!(await runGit(input.path, ["read-tree", "--reset", "-u", checked.tree])).ok) return { kind: "invalid", reason: "Não foi possível aplicar a resolução." };
  if (!(await runGit(input.path, ["update-ref", "HEAD", target, checked.oldHead])).ok) return { kind: "invalid", reason: "A branch mudou durante a resolução." };
  if (!(await runGit(input.path, ["reset", "--mixed", "HEAD"])).ok) return { kind: "invalid", reason: "Não foi possível preservar as alterações pendentes." };
  return { kind: "resolved", extraFiles: checked.extraFiles };
}

async function changedPaths({ path, files }: { path: string; files: string[] }, expectedTree: string, resolvedTree: string) {
  const result = await runGit(path, ["diff", "--name-only", "-z", expectedTree, resolvedTree]);
  if (!result.ok) return [];
  return result.stdout.split("\0").filter((file) => file && !files.includes(file)).sort();
}
