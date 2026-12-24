import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskMachines } from "../src/infra/database/schema";
import { OTHER_HOST_ID } from "./session-interaction-support";
import { openedFlowDevSession } from "./session-interaction-support";
import { timeline } from "./session-timeline-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => {
  await closeTaskFixture();
  await cleanupTerminalFolders();
});

describe("session timeline machine control", () => {
  it("V-03d reports full at the owner or without an owner, stop_only at another owner, and none for a reader", async () => {
    const world = await openedFlowDevSession();
    expect((await timeline(world)).control).toBe("full");
    await world.setup.database.update(taskMachines).set({ hostId: OTHER_HOST_ID, version: 2 }).where(eq(taskMachines.taskId, world.setup.taskId));
    expect((await timeline(world)).control).toBe("stop_only");
    await world.setup.authorize(world.setup.readerId);
    expect((await world.harness.callerFor(world.setup.readerId).session.timeline(world.scope)).control).toBe("none");
    await world.setup.database.delete(taskMachines).where(eq(taskMachines.taskId, world.setup.taskId));
    expect((await timeline(world)).control).toBe("full");
  });
});
