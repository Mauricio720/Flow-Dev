import { afterEach, describe, expect, it } from "vitest";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { MINUTE_MS, ago, executionWorld, seedSession } from "./terminal-execution-support";

afterEach(async () => {
  await closeTaskFixture();
  await cleanupTerminalFolders();
});

describe("session continuation in the execution view", () => {
  it("V-11a links a successor to the session it continues and leaves plain sessions without links", async () => {
    const world = await executionWorld();
    const original = await seedSession(world, { status: "ended", openedAt: ago(3 * MINUTE_MS) });
    const successor = await seedSession(world, { status: "running", openedAt: ago(2 * MINUTE_MS), continuesSessionId: original.id });
    const plain = await seedSession(world, { status: "running", openedAt: ago(MINUTE_MS) });
    const { sessions } = await world.reader.read(world.setup.taskId, world.setup.ownerId, new Date());
    const byId = Object.fromEntries(sessions.map((session) => [session.id, session.continuation]));
    expect(byId[original.id]).toEqual({ previousSessionId: null, successorSessionId: successor.id });
    expect(byId[successor.id]).toEqual({ previousSessionId: original.id, successorSessionId: null });
    expect(byId[plain.id]).toEqual({ previousSessionId: null, successorSessionId: null });
  });
});
