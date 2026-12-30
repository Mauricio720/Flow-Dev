import { writeFile } from "node:fs/promises";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PublicationOpenedCheck } from "../src/application/services/publication/publicationOpenedCheck";
import { PublicationFinisher } from "../src/application/services/publication/publicationFinisher";
import { createBaseBackupCleanup } from "../src/infra/publicationStageComposition";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { openSession, worktreeWorld } from "./worktree-support";
import { backupRefs, gitPathOf, seedBackups } from "./base-backup-support";

afterEach(async () => { vi.restoreAllMocks(); await closeTaskFixture(); await cleanupTerminalFolders(); });

async function finishedWorld() {
  const world = await worktreeWorld();
  await openSession(world);
  const finisher = new PublicationFinisher({ publications: { finish: async () => true }, controls: { requestEnd: vi.fn() }, files: { remove: vi.fn() } as never, log: { finished: vi.fn() }, backups: createBaseBackupCleanup(world.setup.database) });
  const record = { id: crypto.randomUUID(), taskId: world.setup.taskId, projectId: world.setup.project.id, sessionId: null, baseBranch: "main", revision: 1, startedAt: new Date() } as never;
  const finish = (state: "opened" | "blocked") => finisher.finish(record, world.worktree, { state, prUrl: null, reason: null, report: null, category: null } as never, new Date());
  return { world, finish };
}

describe("publication backup cleanup", () => {
  it("V-10j removes the backups of every integration of the work when the pull request opens", async () => {
    const { world, finish } = await finishedWorld();
    const [finished, resolving] = await seedBackups(world, ["resolved", "resolving"]);
    const other = `refs/flow-dev/integracao/${crypto.randomUUID()}/antes`;
    await seedBackups(world, [], other);
    expect(backupRefs(world)).toContain(`${finished}/tentativa`);
    await expect(finish("opened")).resolves.toBe(true);
    expect(backupRefs(world)).toEqual([`${resolving}/antes`, `${resolving}/tentativa`, other].sort());
  });

  it("V-10j keeps the backups while the publication has not opened", async () => {
    const { world, finish } = await finishedWorld();
    await seedBackups(world, ["resolved"]);
    await finish("blocked");
    expect(backupRefs(world)).toHaveLength(2);
  });

  it("V-10j only records a failed cleanup and keeps the publication outcome", async () => {
    const reported = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { world, finish } = await finishedWorld();
    const [prefix] = await seedBackups(world, ["resolved"]);
    await writeFile(gitPathOf(world, `${prefix}/antes.lock`), "locked");
    await expect(finish("opened")).resolves.toBe(true);
    expect(backupRefs(world)).toContain(`${prefix}/antes`);
    expect(reported).toHaveBeenCalledWith("base_backup_cleanup_failed", expect.any(Error));
  });
});

describe("publication opened base check", () => {
  it("records the check after the pull request opens", async () => {
    const check = vi.fn(async () => ({ result: "conflict" as const }));
    const opened = new PublicationOpenedCheck({ check } as never, vi.fn());
    await opened.check({ taskId: "task-1", projectId: "project-1", publicationId: "publication-1", baseBranch: "release" });
    expect(check).toHaveBeenCalledWith({ taskId: "task-1", projectId: "project-1", publicationId: "publication-1", baseBranch: "release", moment: "opened" });
  });

  it("logs a failed post-open check and returns without changing publication outcome", async () => {
    const error = new Error("GitHub unavailable");
    const log = vi.fn();
    const opened = new PublicationOpenedCheck({ check: async () => { throw error; } } as never, log);
    await expect(opened.check({ taskId: "task-1", projectId: "project-1", publicationId: "publication-1", baseBranch: "main" })).resolves.toBeNull();
    expect(log).toHaveBeenCalledWith(error);
  });
});
