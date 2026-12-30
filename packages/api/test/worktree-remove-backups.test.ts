import { writeFile } from "node:fs/promises";
import { access } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { refusalOf } from "./worktree-support";
import { choiceRow, publishedWorld, removeInput } from "./worktree-remove-support";
import { backupRefs, gitPathOf, seedBackups } from "./base-backup-support";

afterEach(async () => { vi.restoreAllMocks(); await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("tasks.worktree.remove integration backups", () => {
  it("V-10j removes the backups of every integration when the worktree is removed", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const world = await publishedWorld();
    await seedBackups(world, ["resolved", "integrated"]);
    expect(backupRefs(world)).toHaveLength(4);
    await world.harness.caller.worktree.remove(removeInput(world));
    expect(backupRefs(world)).toEqual([]);
  });

  it("V-10j keeps the backups when the removal is refused", async () => {
    const world = await publishedWorld();
    await seedBackups(world, ["resolved"]);
    await writeFile(join(world.worktree, "README.md"), "# Mudança\n");
    await refusalOf(world.harness.caller.worktree.remove(removeInput(world)));
    expect(backupRefs(world)).toHaveLength(2);
  });

  it("V-10j removes the worktree and only records a cleanup that fails", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const reported = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const world = await publishedWorld();
    const [prefix] = await seedBackups(world, ["resolved"]);
    await writeFile(gitPathOf(world, `${prefix}/antes.lock`), "locked");
    const stage = await world.harness.caller.worktree.remove(removeInput(world));
    expect(stage).toMatchObject({ branchWarning: null });
    await expect(access(world.worktree)).rejects.toThrow();
    expect((await choiceRow(world)).removedAt).not.toBeNull();
    expect(backupRefs(world)).toContain(`${prefix}/antes`);
    expect(reported).toHaveBeenCalledWith("base_backup_cleanup_failed", expect.any(Error));
  });
});
