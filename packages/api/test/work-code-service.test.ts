import { afterEach, describe, expect, it } from "vitest";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createWorkCodeService } from "../src/infra/workCodeComposition";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { openSession, worktreeWorld } from "./worktree-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("WorkCodeService", () => {
  it("reads the worktree and ignores code changes made only in its source clone", async () => {
    const world = await worktreeWorld("worktree");
    await openSession(world);
    const service = createWorkCodeService(world.setup.database);
    const input = { taskId: world.setup.taskId, projectId: world.setup.project.id };
    const original = await service.current(input);
    await writeFile(join(world.clone, "apps/web/page.ts"), "export const sourceClone = true;\n");
    expect(await service.current(input)).toBe(original);
    await writeFile(join(world.worktree, "apps/web/page.ts"), "export const worktree = true;\n");
    expect(await service.current(input)).not.toBe(original);
  });

  it("reads the clone when the work selected checkout mode", async () => {
    const world = await worktreeWorld("checkout");
    await openSession(world);
    const service = createWorkCodeService(world.setup.database);
    const input = { taskId: world.setup.taskId, projectId: world.setup.project.id };
    const original = await service.current(input);
    await writeFile(join(world.clone, "apps/web/page.ts"), "export const checkout = true;\n");
    expect(await service.current(input)).not.toBe(original);
  });
});
