import { isAbsolute, join } from "node:path";
import { DrizzleBaseIntegrationDao } from "../src/infra/database/dao/worktrees/drizzleBaseIntegrationDao";
import { git, type WorktreeWorld } from "./worktree-support";

const PREFIX = "refs/flow-dev/integracao/";

export async function seedBackups(world: WorktreeWorld, results: ("resolved" | "integrated" | "resolving")[], looseRef?: string) {
  const dao = new DrizzleBaseIntegrationDao(world.setup.database);
  const prefixes: string[] = [];
  for (const result of results) {
    const record = await dao.insert({ taskId: world.setup.taskId, cycleId: null, round: null, publicationId: null, moment: "regression", baseBranch: "main", baseSha: null, result, files: [], extraFiles: [], pullRequests: null, backupRef: null, mergedTree: null, failure: null });
    if (record === "already_resolving") throw new Error("A resolving integration already exists");
    prefixes.push(`${PREFIX}${record.id}`);
    for (const name of ["antes", "tentativa"]) git(world.clone, ["update-ref", `${PREFIX}${record.id}/${name}`, "HEAD"]);
  }
  if (looseRef) git(world.clone, ["update-ref", looseRef, "HEAD"]);
  return prefixes;
}

export function backupRefs(world: WorktreeWorld) {
  return git(world.clone, ["for-each-ref", "--format=%(refname)", PREFIX]).split("\n").filter(Boolean).sort();
}

export function gitPathOf(world: WorktreeWorld, ref: string) {
  const path = git(world.clone, ["rev-parse", "--git-path", ref]);
  return isAbsolute(path) ? path : join(world.clone, path);
}
