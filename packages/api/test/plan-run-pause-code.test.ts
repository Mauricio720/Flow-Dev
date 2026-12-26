import { afterEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { taskTerminalSessions } from "../src/infra/database/schema";
import { HOLD, planRunWorkerWorld, planSessions, runRow } from "./plan-run-step-support";
import { cycle } from "./session-worker-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => { vi.restoreAllMocks(); await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("plan run pause code", () => {
  it("records the launch failure code, then clears it on resume and manual pause", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const world = await planRunWorkerWorld(() => HOLD, [{ taskIds: ["task_01"] }, { taskIds: ["task_02"] }]);
    const started = await world.start();
    await cycle(world);
    const [session] = await planSessions(world);
    await world.setup.database.update(taskTerminalSessions).set({ status: "launch_failed", launchError: "não abriu", launchFailedAt: new Date(), startedAt: null }).where(eq(taskTerminalSessions.id, session!.id));
    await cycle(world);
    const failed = await runRow(world);
    expect(failed).toMatchObject({ state: "paused", pauseCode: "session_launch_failed", pauseReason: expect.stringContaining("não abriu") });
    await world.service.resume({ taskId: world.setup.taskId, actorId: world.setup.ownerId, revision: failed.revision });
    const resumed = await runRow(world);
    expect(resumed).toMatchObject({ state: "running", pauseCode: null, pauseReason: null });
    await world.service.pause({ taskId: world.setup.taskId, actorId: world.setup.ownerId, revision: resumed.revision });
    expect(await runRow(world)).toMatchObject({ state: "paused", pauseCode: null, pauseReason: null });
    expect(started.state).toBe("running");
  });

  it("records session_unfinished when a plan session ends with tasks open", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const world = await planRunWorkerWorld(() => HOLD, [{ taskIds: ["task_01"] }]);
    await world.start();
    await cycle(world);
    const [session] = await planSessions(world);
    await world.setup.database.update(taskTerminalSessions).set({ status: "ended", endedAt: new Date() }).where(eq(taskTerminalSessions.id, session!.id));
    await cycle(world);
    expect(await runRow(world)).toMatchObject({ state: "paused", pauseCode: "session_unfinished" });
  });
});
