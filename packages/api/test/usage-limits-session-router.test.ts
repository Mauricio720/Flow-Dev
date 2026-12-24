import { afterEach, describe, expect, it } from "vitest";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { seedSession } from "./terminal-execution-support";
import { HOST, READ_AT, limitsOf, limitsWorld } from "./usage-limits-router-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("tasks.workAccounts.sessionLimits", () => {
  it("keeps showing the account the session was born in after the work changes to another one", async () => {
    const { world, setup, limits, choices, work, account } = await limitsWorld();
    const [born, current] = [await account({ label: "Pessoal", provider: "claude" }), await account({ label: "Trabalho", provider: "claude" })];
    await limits.saveRead({ hostId: HOST, provider: "claude", accountId: born.id, limits: limitsOf(18), at: READ_AT });
    await limits.saveRead({ hostId: HOST, provider: "claude", accountId: current.id, limits: limitsOf(70), at: READ_AT });
    const session = await seedSession(world, { agentAccountId: born.id });
    await choices.set({ taskId: setup.taskId, provider: "claude", accountId: current.id, chosenBy: setup.ownerId, version: 0 });
    expect(await work(setup.ownerId).sessionLimits({ taskId: setup.taskId, sessionId: session.id })).toMatchObject({ state: "read", limits: limitsOf(18) });
  });

  it("reads the default login of the agent of a session without an account", async () => {
    const { world, setup, limits, work } = await limitsWorld();
    await limits.saveRead({ hostId: HOST, provider: "claude", accountId: null, limits: limitsOf(40), at: READ_AT });
    await limits.saveRead({ hostId: HOST, provider: "codex", accountId: null, limits: limitsOf(5), at: READ_AT });
    const session = await seedSession(world, { agent: "codex", agentAccountId: null });
    expect(await work(setup.ownerId).sessionLimits({ taskId: setup.taskId, sessionId: session.id })).toMatchObject({ limits: limitsOf(5) });
  });

  it("omits the limits of an account that belongs to another person", async () => {
    const { world, setup, limits, work, account } = await limitsWorld();
    const foreign = await account({ label: "Do Bruno", provider: "claude", ownerId: setup.readerId });
    await limits.saveRead({ hostId: HOST, provider: "claude", accountId: foreign.id, limits: limitsOf(18), at: READ_AT });
    const session = await seedSession(world, { agentAccountId: foreign.id });
    expect(await work(setup.ownerId).sessionLimits({ taskId: setup.taskId, sessionId: session.id })).toBeNull();
  });

  it("refuses a reader, even as the owner of the account or an administrator", async () => {
    const { world, setup, work, account } = await limitsWorld();
    const own = await account({ label: "Do Bruno", provider: "claude", ownerId: setup.readerId });
    const session = await seedSession(world, { agentAccountId: own.id });
    await expect(work(setup.readerId).sessionLimits({ taskId: setup.taskId, sessionId: session.id })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("does not find a session of another work", async () => {
    const { setup, work } = await limitsWorld();
    await expect(work(setup.ownerId).sessionLimits({ taskId: setup.taskId, sessionId: crypto.randomUUID() })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("asks for login when the account of the session was removed", async () => {
    const { world, setup, accounts, work, account } = await limitsWorld();
    const removed = await account({ label: "Removida", provider: "claude" });
    const session = await seedSession(world, { agentAccountId: removed.id });
    await accounts.markRemoved({ id: removed.id, at: READ_AT });
    expect(await work(setup.ownerId).sessionLimits({ taskId: setup.taskId, sessionId: session.id })).toEqual({ state: "needs_login" });
  });
});
