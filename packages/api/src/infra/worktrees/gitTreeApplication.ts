import { unrestoredFailure } from "../../application/services/worktrees/restoreFailure";
import { runGit } from "../terminal/gitCommands";
import { ignoredCollision } from "./gitIgnoredCollision";
import { saveIntegrationRef } from "./gitIntegrationRefs";
import { isCurrentBranch, restoreWork } from "./gitWorkRestoration";
import { workSnapshot } from "./gitWorkSnapshot";

type Snapshot = { head: string; commit: string; tree: string };
export type ApplyInput = { path: string; branch: string; id: string; mergedTree: string; branchTarget: string | null; snapshot: Snapshot; failure: string; beforeApply?: () => Promise<void> };
export type ApplyResult = { kind: "applied" } | { kind: "changed" } | { kind: "refused"; reason: string };

export async function applyTree(input: ApplyInput): Promise<ApplyResult> {
  const ignored = await ignoredCollision(input.path, input.mergedTree);
  if (!ignored.ok) return refused("Não foi possível conferir os arquivos ignorados.");
  if (ignored.file) return refused(`A base sobrescreveria o arquivo ignorado ${ignored.file}.`);
  const backup = { path: input.path, id: input.id, name: "antes" as const, commit: input.snapshot.commit };
  if (!(await saveIntegrationRef(backup))) return refused("Não foi possível guardar a cópia de segurança da integração.");
  await input.beforeApply?.();
  const latest = await workSnapshot(input.path);
  if (!latest || latest.head !== input.snapshot.head || !(await isCurrentBranch(input.path, input.branch))) return refused("A pasta do trabalho ou a branch mudou durante a integração.");
  if (latest.tree !== input.snapshot.tree) return { kind: "changed" };
  return writeOrRestore(input);
}

function refused(reason: string) {
  return { kind: "refused" as const, reason };
}

async function writeOrRestore(input: ApplyInput): Promise<ApplyResult> {
  const failure = await write(input).catch(() => input.failure);
  if (!failure) return { kind: "applied" };
  return refused(await restoreWork({ ...input, incoming: input.mergedTree }) ? failure : unrestoredFailure(failure, input.id));
}

async function write({ path, mergedTree, branchTarget, snapshot, failure }: ApplyInput) {
  if (!(await runGit(path, ["read-tree", "--reset", "-u", mergedTree])).ok) return failure;
  if (!branchTarget) return null;
  if (!(await runGit(path, ["update-ref", "HEAD", branchTarget, snapshot.head])).ok) return "A branch mudou durante a integração.";
  const separated = await runGit(path, ["reset", "--mixed", "HEAD"]);
  return separated.ok ? null : "Não foi possível separar a base das mudanças pendentes.";
}
