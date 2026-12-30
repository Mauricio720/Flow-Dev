import { join } from "node:path";
import { readFile, writeFile } from "node:fs/promises";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WorkBaseService } from "../src/application/services/worktrees/workBaseService";
import { regressionCycleView } from "../src/application/services/review/regressionCycleView";
import { createWorkBaseResolution, createWorkBaseService } from "../src/infra/workBaseComposition";
import { DrizzleBaseIntegrationDao } from "../src/infra/database/dao/worktrees/drizzleBaseIntegrationDao";
import { readRegressionCycleView } from "../src/infra/database/dao/review/drizzleReviewCycleView";
import { GitBaseBranchSource } from "../src/infra/worktrees/gitBaseBranchSource";
import { GitBaseIntegrator } from "../src/infra/worktrees/gitBaseIntegrator";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { git } from "./worktree-support";
import { CONFLICT_PATH, conflictingWorld, regressionCycle } from "./regression-integration-support";

const UNRESTORED = "A pasta do trabalho não pôde ser restaurada";
afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

async function integrating() {
  const world = await conflictingWorld();
  const cycle = await regressionCycle(world);
  const scope = { taskId: cycle.taskId, projectId: cycle.projectId, cycleId: cycle.id };
  const head = git(world.worktree, ["rev-parse", "HEAD"]);
  const integrate = () => createWorkBaseService(world.setup.database).integrate({ ...scope, round: 1 });
  expect((await integrate()).kind).toBe("conflict");
  const records = () => new DrizzleBaseIntegrationDao(world.setup.database).listForCycle(cycle.id);
  const lockGit = () => writeFile(join(git(world.worktree, ["rev-parse", "--absolute-git-dir"]), "index.lock"), "");
  return { world, cycle, scope, head, integrate, records, lockGit };
}

describe("regression integration recovery", () => {
  it("restores an interrupted resolution and recalculates the integration", async () => {
    const record = { id: "integration-1", taskId: "task-1", cycleId: "cycle-1", round: 1, publicationId: null, moment: "regression" as const, baseBranch: "main", baseSha: "a".repeat(40), result: "resolving" as const, files: [{ path: "src/a.ts", decision: null, reason: null }], extraFiles: [], pullRequests: null, backupRef: null, mergedTree: null, failure: null, createdAt: new Date(), finishedAt: null };
    const restore = vi.fn(async () => true);
    const begin = vi.fn(async () => ({ kind: "integrated" as const, baseSha: "b".repeat(40), backupRef: "refs/flow-dev/integracao/integration-1/antes", mergedTree: "c".repeat(40) }));
    const finish = vi.fn(async () => record);
    let open = record as typeof record | null;
    const service = new WorkBaseService({
      tasks: async () => ({ issueNumber: 41, repository: { owner: "acme", name: "repo" }, checkoutRoot: "/tmp/checkout", checkoutPath: "/tmp/worktree", mode: "worktree" }),
      origins: { defaultBase: async () => "main", isValidBranchName: async () => true },
      integrator: { check: async () => ({ kind: "mergeable" as const, baseSha: "b".repeat(40) }), begin, complete: vi.fn(), restore, discard: vi.fn() },
      integrations: { insert: async () => ({ ...record, result: "resolving" as const }), finish, setFiles: vi.fn(), setPullRequests: vi.fn(), openForTask: async () => open, latest: async () => null, listForCycle: vi.fn(), idsForTask: vi.fn() },
      code: { current: async () => "resolved-tree" },
    });
    const result = await service.integrate({ taskId: record.taskId, projectId: "project-1", cycleId: record.cycleId!, round: 1 });
    expect(restore).toHaveBeenCalledWith(expect.objectContaining({ id: record.id, baseSha: record.baseSha }));
    expect(begin).toHaveBeenCalledOnce();
    expect(result).toEqual({ kind: "ready", codeTree: "resolved-tree" });
    expect(finish).toHaveBeenCalledWith(expect.objectContaining({ id: record.id, result: "integrated" }));
    open = null;
  });
});

describe("retomada da integração com git real", () => {
  it("desfaz por inteiro e recomeça quando o serviço cai depois de mover a branch", async () => {
    const { world, head, integrate, records } = await integrating();
    const [first] = await records();
    await writeFile(join(world.worktree, CONFLICT_PATH), "export const value = 'base and work';\n");
    const branch = git(world.worktree, ["symbolic-ref", "--short", "HEAD"]);
    await new GitBaseIntegrator(new GitBaseBranchSource()).complete({ id: first!.id, checkoutRoot: world.clone, path: world.worktree, branch, baseSha: world.baseSha, files: [CONFLICT_PATH] });
    expect(git(world.worktree, ["rev-parse", "HEAD"])).toBe(world.baseSha);
    expect((await integrate()).kind).toBe("conflict");
    expect(git(world.worktree, ["rev-parse", "HEAD"])).toBe(head);
    expect(await readFile(join(world.worktree, CONFLICT_PATH), "utf8")).toContain("<<<<<<< ");
    expect((await records()).map(({ result, failure }) => ({ result, failure }))).toEqual([{ result: "resolving", failure: null }, { result: "failed", failure: "A integração foi interrompida e restaurada." }]);
  });

  it("diz no registro e na tela quando a pasta não pode ser restaurada", async () => {
    const { world, cycle, scope, records, lockGit } = await integrating();
    await lockGit();
    expect(await createWorkBaseResolution(world.setup.database).restore({ ...scope, operatorId: world.setup.ownerId, failure: "parada" })).toBe(false);
    const [record] = await records();
    expect(record).toMatchObject({ result: "failed", failure: expect.stringContaining(UNRESTORED) });
    const view = (await readRegressionCycleView(world.setup.database, cycle.id))!;
    const shown = (state: "failed" | "stopped") => regressionCycleView({ view: { ...view, state, failure: "parada", stopReason: null }, endedAt: null, code: "current", needsAnswer: false });
    expect(shown("failed")).toMatchObject({ failure: record!.failure, stopReason: null });
    expect(shown("stopped")).toMatchObject({ failure: "parada", stopReason: record!.failure });
  });

  it("não recomeça a integração sobre uma pasta que não voltou", async () => {
    const { world, head, integrate, records, lockGit } = await integrating();
    await lockGit();
    expect(await integrate()).toMatchObject({ kind: "refused", reason: expect.stringContaining(UNRESTORED) });
    expect(await records()).toHaveLength(1);
    expect(git(world.worktree, ["rev-parse", "HEAD"])).toBe(head);
  });
});
