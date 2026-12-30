import { access } from "node:fs/promises";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WorkBaseService } from "../src/application/services/worktrees/workBaseService";
import { createWorkBaseService } from "../src/infra/workBaseComposition";
import { publicationBaseWorld } from "./publication-base-real-support";
import { PR_URL, openPullRequest } from "./publication-opened-real-support";
import { BASE_CONTENT, WORK_CONTENT, advanceBaseWith } from "./regression-integration-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { git } from "./worktree-support";

afterEach(async () => { vi.restoreAllMocks(); await closeTaskFixture(); await cleanupTerminalFolders(); });

const work = () => publicationBaseWorld({ work: { "src/a.ts": WORK_CONTENT } });
const backups = (clone: string) => git(clone, ["for-each-ref", "--format=%(refname)", "refs/flow-dev/integracao"]);

describe("conferência depois que o PR abre", () => {
  it("V-10g registra o conflito com os arquivos quando a base avançou antes do PR abrir", async () => {
    const world = await work();
    await world.start();
    await advanceBaseWith(world, "src/a.ts", BASE_CONTENT);
    await openPullRequest(world);
    expect(await world.latest("opened")).toMatchObject({ result: "conflict", files: [{ path: "src/a.ts" }] });
    expect((await world.service.stage(world.scope)).baseCheck).toMatchObject({ moment: "opened", result: "conflict", blocking: false, files: [{ path: "src/a.ts" }] });
  });

  it("V-10h registra current quando não há conflito, com um registro por momento", async () => {
    const world = await work();
    await world.start();
    await openPullRequest(world);
    expect(await world.latest("opened")).toMatchObject({ result: "current", files: [] });
    expect((await world.integrations()).map((record) => record.moment).sort()).toEqual(["opened", "publication"]);
  });

  it("V-10i mantém a publicação aberta, com o link, e remove a worktree quando a conferência falha", async () => {
    const world = await work();
    await world.start();
    const check = WorkBaseService.prototype.check;
    vi.spyOn(WorkBaseService.prototype, "check").mockImplementation(function (this: WorkBaseService, input) {
      return input.moment === "opened" ? Promise.reject(new Error("GitHub fora do ar")) : check.call(this, input);
    });
    const reported = vi.spyOn(console, "error").mockImplementation(() => undefined);
    await openPullRequest(world);
    expect(await world.publications()).toMatchObject([{ state: "opened", prUrl: PR_URL }]);
    expect(await world.latest("opened")).toBeNull();
    expect(reported).toHaveBeenCalledWith("publication_opened_base_check_failed", expect.any(Error));
    await expect(access(world.worktree)).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("V-10j não deixa referência de integração do trabalho no clone depois que o PR abre", async () => {
    const world = await work();
    await advanceBaseWith(world, "apps/web/page.ts", BASE_CONTENT);
    const [regression] = (await world.cycles()).filter((cycle) => cycle.kind === "regression");
    await createWorkBaseService(world.setup.database).integrate({ ...world.scope, cycleId: regression!.id, round: 1 });
    await world.approveRegression();
    expect(backups(world.clone)).not.toBe("");
    await world.start();
    await openPullRequest(world);
    expect(await world.publications()).toMatchObject([{ state: "opened" }]);
    expect(backups(world.clone)).toBe("");
  });
});
