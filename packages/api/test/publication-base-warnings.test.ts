import { afterEach, describe, expect, it, vi } from "vitest";
import { RepositoryAuthorizationService } from "../src/application/github/repositoryAuthorizationService";
import { publicationBaseWorld } from "./publication-base-real-support";
import { publishPullRequest } from "./pull-request-publish-support";
import { BASE_CONTENT, WORK_CONTENT, advanceBaseWith } from "./regression-integration-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { git } from "./worktree-support";

const PULL_REQUEST = { number: 90, title: "Outro trabalho", headBranch: "outro" };
const GITHUB_LIMIT_MS = 10_000;

afterEach(async () => { vi.useRealTimers(); vi.restoreAllMocks(); await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("avisos da conferência na publicação", () => {
  it("V-09a publica e traz número, título e arquivo do PR que conflita com o trabalho", async () => {
    const world = await publicationBaseWorld({ work: { "mine.ts": WORK_CONTENT } });
    await publishPullRequest(world, { number: PULL_REQUEST.number, path: "mine.ts" });
    world.listOpen.mockResolvedValue([PULL_REQUEST]);
    await expect(world.start()).resolves.toMatchObject({ state: "publishing" });
    expect((await world.latest("publication"))!.pullRequests).toEqual([{ number: 90, title: "Outro trabalho", files: ["mine.ts"] }]);
    expect((await world.service.stage(world.scope)).baseCheck).toMatchObject({ result: "current", blocking: false, pullRequests: [{ number: 90 }] });
  });

  it("V-09d publica sem a lista quando a API passa de 10 s no relógio controlado", async () => {
    const world = await publicationBaseWorld({ work: { "mine.ts": WORK_CONTENT } });
    world.listOpen.mockImplementation(async () => {
      await vi.advanceTimersByTimeAsync(GITHUB_LIMIT_MS);
      vi.useRealTimers();
      return new Promise<never>(() => undefined);
    });
    vi.spyOn(RepositoryAuthorizationService.prototype, "accessToken").mockImplementation(async () => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      return "user-token";
    });
    await expect(world.start()).resolves.toMatchObject({ state: "publishing" });
    expect((await world.latest("publication"))!.pullRequests).toBeNull();
    expect(world.listOpen).toHaveBeenCalledOnce();
  });

  it("V-09f publica sem worktree em conflito, lista os arquivos e não altera o clone na conferência", async () => {
    const world = await publicationBaseWorld({ mode: "checkout", work: { "src/a.ts": WORK_CONTENT } });
    await advanceBaseWith(world, "src/a.ts", BASE_CONTENT);
    const before = world.snapshot();
    await expect(world.start()).resolves.toMatchObject({ state: "publishing" });
    expect((await world.service.stage(world.scope)).baseCheck).toMatchObject({ result: "conflict", blocking: false, files: [{ path: "src/a.ts" }] });
    expect(world.snapshot()).toEqual(before);
    expect(await world.file("src/a.ts")).toBe(WORK_CONTENT);
    expect(git(world.clone, ["for-each-ref", "--format=%(refname)", "refs/flow-dev"])).toBe("");
  });
});
