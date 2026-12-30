import { runGit } from "../terminal/gitCommands";
import { integrationRef } from "./gitIntegrationRefs";
import { saveAttempt } from "./gitRestoreAttempt";
import { removeCreated, writeTarget } from "./gitRestoreFiles";
import { stageAll, withTemporaryIndex } from "./gitWorkSnapshot";
import { branchCheckoutPath } from "./worktreeGit";

const PENDING_OPERATIONS = ["merge", "rebase", "cherry-pick", "revert"];
const MISSING_REF_EXIT_CODE = 1;

export type RestoreTarget = { path: string; branch: string; id: string; incoming: string };
type Backup = { head: string; tree: string };

export function restoreWork(input: RestoreTarget): Promise<boolean> {
  return restore(input).catch(() => false);
}

export async function isCurrentBranch(path: string, branch: string) {
  const head = await runGit(path, ["symbolic-ref", "--quiet", "--short", "HEAD"]);
  return head.ok && head.stdout.trim() === branch;
}

async function restore(input: RestoreTarget) {
  const backup = await readBackup(input);
  if (backup === "untouched") return true;
  const attempt = backup ? await saveAttempt(input) : null;
  if (!backup || !attempt || !(await returnToBranch(input, backup.head))) return false;
  if (!(await writeTarget(input.path, { current: attempt.tree, target: backup.tree, incoming: input.incoming }))) return false;
  if (!(await removeCreated({ path: input.path, id: input.id, attempt }, backup.tree))) return false;
  if (!(await runGit(input.path, ["reset", "--mixed", "-q", "HEAD"])).ok) return false;
  return isRestored(input, backup);
}

async function readBackup(input: RestoreTarget): Promise<Backup | "untouched" | null> {
  const ref = integrationRef(input.id, "antes");
  const saved = await runGit(input.path, ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]);
  if (!saved.ok) return saved.exitCode === MISSING_REF_EXIT_CODE ? "untouched" : null;
  const head = await runGit(input.path, ["rev-parse", "--verify", `${ref}^1`]);
  const tree = await runGit(input.path, ["rev-parse", "--verify", `${ref}^{tree}`]);
  return head.ok && tree.ok ? { head: head.stdout.trim(), tree: tree.stdout.trim() } : null;
}

async function returnToBranch(input: RestoreTarget, head: string) {
  const onBranch = await isCurrentBranch(input.path, input.branch);
  if (!onBranch && await branchCheckoutPath(input.path, { branch: input.branch, ownPath: input.path })) return false;
  for (const operation of PENDING_OPERATIONS) await runGit(input.path, [operation, "--quit"]);
  const ref = `refs/heads/${input.branch}`;
  const tip = await runGit(input.path, ["rev-parse", "--verify", "--quiet", ref]);
  if (tip.stdout.trim() !== head && !(await runGit(input.path, ["update-ref", ref, head])).ok) return false;
  return onBranch || (await runGit(input.path, ["symbolic-ref", "HEAD", ref])).ok;
}

async function isRestored(input: RestoreTarget, backup: Backup) {
  const head = await runGit(input.path, ["rev-parse", "--verify", "HEAD"]);
  if (!head.ok || head.stdout.trim() !== backup.head || !(await isCurrentBranch(input.path, input.branch))) return false;
  const tree = await withTemporaryIndex(input.path, async (env) => {
    const read = await runGit(input.path, ["read-tree", backup.tree], undefined, env);
    return read.ok ? stageAll(input.path, env) : null;
  });
  return tree === backup.tree;
}
