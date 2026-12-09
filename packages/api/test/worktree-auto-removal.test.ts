import { afterEach, describe, expect, it, vi } from "vitest";
import { access, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { PublicationFinisher } from "../src/application/services/publication/publicationFinisher";
import type { PublicationOutcome } from "../src/application/services/publication/publicationReport";
import { DrizzlePublicationDao } from "../src/infra/database/dao/publication/drizzlePublicationDao";
import { DrizzleSessionControlDao } from "../src/infra/database/dao/terminal/drizzleSessionControlDao";
import { createWorktreeRemovalService } from "../src/infra/publicationStageComposition";
import { createPublicationWorktreeCleanup } from "../src/infra/worktreeComposition";
import { closeTaskFixture } from "./task-api-support";
import { HARNESS_NOW } from "./terminal-harness";
import { cleanupTerminalFolders } from "./terminal-support";
import { ISSUE_BRANCH, git } from "./worktree-support";
import { choiceRow, localBranch, publishedWorld } from "./worktree-remove-support";

afterEach(async () => { vi.restoreAllMocks(); await closeTaskFixture(); await cleanupTerminalFolders(); });

type World = Awaited<ReturnType<typeof publishedWorld>>;

const OPENED: PublicationOutcome = { category: "opened", state: "opened", prUrl: "https://github.com/acme/shop/pull/57", reason: null, commits: [], leftOut: [], report: null };
const CLEANUP_MARKER = "cleanup-ran";
const WRITE_MARKER_SCRIPT = `node -e "require('fs').writeFileSync('../${CLEANUP_MARKER}', process.cwd())"`;

function finisherOf(world: World, log = { removed: vi.fn(), autoRemovalSkipped: vi.fn() }) {
  const database = world.setup.database;
  const files = { read: async () => null, remove: async () => {} };
  const worktreeCleanup = createPublicationWorktreeCleanup(database, { log, now: () => HARNESS_NOW });
  return { log, finisher: new PublicationFinisher({ publications: new DrizzlePublicationDao(database), controls: new DrizzleSessionControlDao(database), files, log: { finished: () => {} }, worktreeCleanup }) };
}

async function finishOpened(world: World, finisher: PublicationFinisher) {
  const record = await new DrizzlePublicationDao(world.setup.database).latestForTask(world.setup.taskId);
  return finisher.finish(record!, world.worktree, OPENED, HARNESS_NOW);
}

async function pushCleanupScript(world: World, script: string) {
  await writeFile(join(world.worktree, "package.json"), JSON.stringify({ name: "shop", private: true, scripts: { "worktree:cleanup": script } }));
  git(world.worktree, ["add", "package.json"]);
  git(world.worktree, ["-c", "user.name=Flow", "-c", "user.email=flow@example.test", "commit", "-q", "-m", "chore: cleanup script"]);
  git(world.worktree, ["push", "-q"]);
}

describe("automatic worktree removal after an opened publication", () => {
  it("removes the clean and pushed worktree with its branch once the pull request is opened", async () => {
    const world = await publishedWorld("publishing");
    const { finisher, log } = finisherOf(world);
    expect(await finishOpened(world, finisher)).toBe(true);
    await expect(access(world.worktree)).rejects.toThrow();
    expect(localBranch(world)).toBe("");
    expect(await choiceRow(world)).toMatchObject({ removedAt: HARNESS_NOW, removedBy: world.setup.ownerId });
    expect(log.removed).toHaveBeenCalledWith({ taskId: world.setup.taskId, branchDeleted: true });
    expect(log.autoRemovalSkipped).not.toHaveBeenCalled();
  });

  it("runs the project's worktree:cleanup script inside the worktree before deleting the folder", async () => {
    const world = await publishedWorld("publishing");
    await pushCleanupScript(world, WRITE_MARKER_SCRIPT);
    await finishOpened(world, finisherOf(world).finisher);
    expect(await readFile(join(dirname(world.worktree), CLEANUP_MARKER), "utf8")).toBe(world.worktree);
    await expect(access(world.worktree)).rejects.toThrow();
  });

  it("keeps the worktree and logs why when it has uncommitted changes", async () => {
    const world = await publishedWorld("publishing");
    await writeFile(join(world.worktree, "README.md"), "# Mudança\n");
    const { finisher, log } = finisherOf(world);
    expect(await finishOpened(world, finisher)).toBe(true);
    await access(world.worktree);
    expect(localBranch(world)).toContain(ISSUE_BRANCH);
    expect((await choiceRow(world)).removedAt).toBeNull();
    expect(log.autoRemovalSkipped).toHaveBeenCalledWith({ taskId: world.setup.taskId, reason: "Há mudanças não commitadas no worktree" });
  });

  it("still removes the worktree and warns when the project cleanup fails", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const world = await publishedWorld();
    await pushCleanupScript(world, `node -e "process.stderr.write('banco ocupado'); process.exit(1)"`);
    const removal = createWorktreeRemovalService(world.setup.database);
    const outcome = await removal.remove({ taskId: world.setup.taskId, issueNumber: 41, checkoutRoot: world.clone, actorId: world.setup.ownerId, at: HARNESS_NOW });
    expect(outcome.branchWarning).toMatch(/limpeza do projeto \(worktree:cleanup\) falhou: .*banco ocupado/s);
    await expect(access(world.worktree)).rejects.toThrow();
  });
});
