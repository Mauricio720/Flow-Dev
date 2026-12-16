import { afterEach, describe, expect, it } from "vitest";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { FAILED_AT, HOST, READ_AT, limitsOf, limitsWorld } from "./usage-limits-router-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("agentAccounts.limits", () => {
  it("V-05a returns the owner's logged-in accounts as read, plus the host default login", async () => {
    const { limits, owner, account } = await limitsWorld();
    const pessoal = await account({ label: "Pessoal", provider: "claude" });
    const codex = await account({ label: "Codex A", provider: "codex" });
    for (const [accountId, provider, percent] of [[pessoal.id, "claude", 18], [codex.id, "codex", 100], [null, "claude", 40]] as const) await limits.saveRead({ hostId: HOST, provider, accountId, limits: limitsOf(percent), at: READ_AT });
    const result = await owner.limits();
    expect(result.accounts).toEqual([{ accountId: pessoal.id, state: "read", limits: limitsOf(18), readAt: READ_AT.toISOString(), failedAt: null, failure: null }, { accountId: codex.id, state: "read", limits: limitsOf(100), readAt: READ_AT.toISOString(), failedAt: null, failure: null }]);
    expect(result.defaultLogin.claude).toMatchObject({ state: "read", limits: limitsOf(40) });
    expect(result.defaultLogin.codex).toEqual({ state: "pending", failedAt: null, failure: null });
  });

  it("V-05b gives a person without accounts only the default login, never Ana's accounts", async () => {
    const { limits, owner, other, account } = await limitsWorld();
    const pessoal = await account({ label: "Pessoal", provider: "claude" });
    await limits.saveRead({ hostId: HOST, provider: "claude", accountId: pessoal.id, limits: limitsOf(18), at: READ_AT });
    await limits.saveRead({ hostId: HOST, provider: "claude", accountId: null, limits: limitsOf(40), at: READ_AT });
    const forOther = await other.limits();
    expect(forOther.accounts).toEqual([]);
    expect(JSON.stringify(forOther)).not.toContain(pessoal.id);
    expect(forOther.defaultLogin).toEqual((await owner.limits()).defaultLogin);
  });

  it("V-05c shows a logged-out account without numbers and omits a removed account", async () => {
    const { limits, owner, accounts, account } = await limitsWorld();
    const loggedOut = await account({ label: "Deslogada", provider: "claude", status: "logged_out" });
    const removed = await account({ label: "Removida", provider: "codex" });
    for (const target of [loggedOut, removed]) await limits.saveRead({ hostId: HOST, provider: target.provider, accountId: target.id, limits: limitsOf(70), at: READ_AT });
    await accounts.markRemoved({ id: removed.id, at: READ_AT });
    expect((await owner.limits()).accounts).toEqual([{ accountId: loggedOut.id, state: "needs_login" }]);
  });

  it("V-05f reports pending without a reading, pending with only a failure, and a missing Codex CLI", async () => {
    const { limits, owner, account, codexMissing } = await limitsWorld();
    const fresh = await account({ label: "Nova", provider: "claude" });
    const failing = await account({ label: "Falhando", provider: "claude" });
    await limits.saveFailure({ hostId: HOST, provider: "claude", accountId: failing.id, failure: "O provedor não respondeu a tempo", at: FAILED_AT });
    await codexMissing();
    const result = await owner.limits();
    expect(result.accounts).toEqual([{ accountId: fresh.id, state: "pending", failedAt: null, failure: null }, { accountId: failing.id, state: "pending", failedAt: FAILED_AT.toISOString(), failure: "O provedor não respondeu a tempo" }]);
    expect(result.defaultLogin.codex).toEqual({ state: "not_installed" });
  });
});
