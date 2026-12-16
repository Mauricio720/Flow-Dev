import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskTerminalSessions } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { executionWorld, seedSession } from "./terminal-execution-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const TOKENS_AT = new Date("2026-12-16T17:00:00.000Z");
const READ_AT = new Date("2026-12-16T17:01:00.000Z");

describe("tokens in the execution read", () => {
  it("V-08f returns the totals with their sum and time, and null for a session without totals", async () => {
    const world = await executionWorld();
    const counted = await seedSession(world, { status: "ended", runtime: "flow_dev" });
    const legacy = await seedSession(world, { status: "ended", runtime: "flow_dev" });
    await world.setup.database.update(taskTerminalSessions).set({ tokensInput: 1200, tokensCacheRead: 250_000, tokensCacheWrite: 8000, tokensOutput: 3400, tokensAt: TOKENS_AT }).where(eq(taskTerminalSessions.id, counted.id));
    const { sessions } = await world.reader.read(world.setup.taskId, world.setup.ownerId, READ_AT);
    expect(sessions.find((session) => session.id === counted.id)?.tokens).toEqual({ input: 1200, cacheRead: 250_000, cacheWrite: 8000, output: 3400, total: 262_600, at: TOKENS_AT.toISOString() });
    expect(sessions.find((session) => session.id === legacy.id)?.tokens).toBeNull();
  });
});
