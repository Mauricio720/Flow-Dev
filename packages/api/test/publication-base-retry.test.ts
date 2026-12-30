import { afterEach, describe, expect, it, vi } from "vitest";
import { DrizzlePublicationDao } from "../src/infra/database/dao/publication/drizzlePublicationDao";
import { createWorkBaseService } from "../src/infra/workBaseComposition";
import { GitBaseBranchSource } from "../src/infra/worktrees/gitBaseBranchSource";
import { taskTerminalSessions } from "../src/infra/database/schema";
import { publicationBaseWorld, type PublicationBaseWorld } from "./publication-base-real-support";
import { BASE_CONTENT, WORK_CONTENT, advanceBaseWith, advanceBranchWith } from "./regression-integration-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { HARNESS_NOW } from "./terminal-harness";
import { git, githubOf } from "./worktree-support";

const RESOLVED = "export const value = 'base and work';\n";
const WORK_BRANCH = "flow/issue-41";

afterEach(async () => { vi.restoreAllMocks(); await closeTaskFixture(); await cleanupTerminalFolders(); });

function commit(world: PublicationBaseWorld, message: string) {
  git(world.folder, ["add", "-A"]);
  git(world.folder, ["commit", "-qm", message]);
}

async function conflictingPublication() {
  const world = await publicationBaseWorld({ work: { "src/a.ts": WORK_CONTENT } });
  await advanceBaseWith(world, "src/a.ts", BASE_CONTENT);
  return world;
}

async function openedWithPushedCommit(world: PublicationBaseWorld) {
  const view = await world.start();
  commit(world, "trabalho publicado");
  git(world.folder, ["push", "-q", githubOf(world.clone), `HEAD:${WORK_BRANCH}`]);
  const [publication] = await world.publications();
  await new DrizzlePublicationDao(world.setup.database).finish({ id: publication!.id, revision: publication!.revision, state: "opened", prUrl: "https://github.com/acme/private/pull/57", reason: null, report: null, at: HARNESS_NOW });
  await world.setup.database.update(taskTerminalSessions).set({ status: "ended", endedAt: HARNESS_NOW });
  expect(view.state).toBe("publishing");
  return git(world.folder, ["rev-parse", "HEAD"]);
}

describe("nova tentativa de publicar depois do conflito", () => {
  it("V-07f publica no clique seguinte depois que a pessoa resolve na pasta e a Regressão volta a valer", async () => {
    const world = await conflictingPublication();
    await expect(world.start()).rejects.toMatchObject({ reason: "publication_base_conflict" });
    commit(world, "trabalho");
    git(world.folder, ["fetch", "-q", githubOf(world.clone), world.baseBranch]);
    expect(() => git(world.folder, ["merge", "-q", "FETCH_HEAD"])).toThrow();
    await world.put("src/a.ts", RESOLVED);
    commit(world, "junta a base");
    await world.approveRegression();
    await expect(world.start()).resolves.toMatchObject({ state: "publishing" });
    expect(await world.latest("publication")).toMatchObject({ result: "current", files: [] });
  });

  it("V-07g mostra o motivo da Regressão vencida sem buscar a base", async () => {
    const world = await conflictingPublication();
    await world.put("src/b.ts", "export const later = true;\n");
    const fetchBase = vi.spyOn(GitBaseBranchSource.prototype, "fetch");
    await expect(world.start()).rejects.toMatchObject({ reason: "publication_unavailable", fieldErrors: { blockReason: expect.stringContaining("regression") } });
    expect(fetchBase).not.toHaveBeenCalled();
    expect(await world.latest("publication")).toBeNull();
  });

  it("V-07h recusa publicar de novo em conflito e mantém o commit já enviado na branch", async () => {
    const world = await publicationBaseWorld({ work: { "src/a.ts": WORK_CONTENT } });
    const pushed = await openedWithPushedCommit(world);
    await advanceBaseWith(world, "src/a.ts", BASE_CONTENT);
    await world.put("src/b.ts", "export const more = true;\n");
    await world.approveRegression();
    await expect(world.start()).rejects.toMatchObject({ reason: "publication_base_conflict", fieldErrors: { files: "src/a.ts" } });
    expect(await world.publications()).toHaveLength(1);
    expect(git(githubOf(world.clone), ["rev-parse", WORK_BRANCH])).toBe(pushed);
  });

  it("V-07e usa na próxima integração a base escolhida na publicação recusada", async () => {
    const world = await publicationBaseWorld({ work: { "src/a.ts": WORK_CONTENT } });
    git(world.clone, ["push", "-q", githubOf(world.clone), `${world.baseBranch}:release`]);
    await advanceBranchWith(world, { branch: "release", path: "src/a.ts", content: BASE_CONTENT });
    await expect(world.start("release")).rejects.toMatchObject({ reason: "publication_base_conflict" });
    const [regression] = (await world.cycles()).filter((cycle) => cycle.kind === "regression");
    const integration = await createWorkBaseService(world.setup.database).integrate({ ...world.scope, cycleId: regression!.id, round: 1 });
    expect(integration).toMatchObject({ kind: "conflict", integration: { baseBranch: "release" } });
  });
});
