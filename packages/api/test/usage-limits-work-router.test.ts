import { afterEach, describe, expect, it } from "vitest";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { HOST, READ_AT, limitsOf, limitsWorld } from "./usage-limits-router-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("tasks.workAccounts.limits", () => {
  it("V-05d refuses a person who only reads the work", async () => {
    const { setup, work } = await limitsWorld();
    await expect(work(setup.readerId).limits({ taskId: setup.taskId })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("V-05e shows the chosen account for one provider and the default login for the other", async () => {
    const { setup, limits, choices, work, account } = await limitsWorld();
    const pessoal = await account({ label: "Pessoal", provider: "claude" });
    await limits.saveRead({ hostId: HOST, provider: "claude", accountId: pessoal.id, limits: limitsOf(18), at: READ_AT });
    await limits.saveRead({ hostId: HOST, provider: "claude", accountId: null, limits: limitsOf(40), at: READ_AT });
    await limits.saveRead({ hostId: HOST, provider: "codex", accountId: null, limits: limitsOf(5), at: READ_AT });
    await choices.set({ taskId: setup.taskId, provider: "claude", accountId: pessoal.id, chosenBy: setup.ownerId, version: 0 });
    const result = await work(setup.ownerId).limits({ taskId: setup.taskId });
    expect(result.claude).toMatchObject({ state: "read", limits: limitsOf(18) });
    expect(result.codex).toMatchObject({ state: "read", limits: limitsOf(5) });
  });

  it("uses the default login of both providers when the work has no chosen account", async () => {
    const { setup, limits, work } = await limitsWorld();
    await limits.saveRead({ hostId: HOST, provider: "claude", accountId: null, limits: limitsOf(40), at: READ_AT });
    const result = await work(setup.ownerId).limits({ taskId: setup.taskId });
    expect(result.claude).toMatchObject({ state: "read", limits: limitsOf(40) });
    expect(result.codex).toEqual({ state: "pending", failedAt: null, failure: null });
  });

  it("returns no numbers when the chosen account was logged out or removed", async () => {
    const { setup, limits, choices, accounts, work, account } = await limitsWorld();
    const removed = await account({ label: "Removida", provider: "claude" });
    await limits.saveRead({ hostId: HOST, provider: "claude", accountId: removed.id, limits: limitsOf(18), at: READ_AT });
    await choices.set({ taskId: setup.taskId, provider: "claude", accountId: removed.id, chosenBy: setup.ownerId, version: 0 });
    await accounts.markRemoved({ id: removed.id, at: READ_AT });
    expect((await work(setup.ownerId).limits({ taskId: setup.taskId })).claude).toEqual({ state: "needs_login" });
  });
});
