import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import type { UsageLimitsView } from "../src/application/usage-limits/usageLimitsTypes";
import { DrizzleAgentAccountDao } from "../src/infra/database/dao/agent-accounts/drizzleAgentAccountDao";
import { DrizzleUsageLimitsDao } from "../src/infra/database/dao/usage-limits/drizzleUsageLimitsDao";
import { agentAccounts, agentUsageLimits } from "../src/infra/database/schema";
import { closeTaskFixture, taskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

const HOST = "host-1";
const READ_AT = new Date("2026-12-16T16:02:00.000Z");
const FAILED_AT = new Date("2026-12-16T16:04:00.000Z");
const READ_AGAIN_AT = new Date("2026-12-16T16:06:00.000Z");
const limitsOf = (usedPercent: number): UsageLimitsView => ({ available: true, windows: [{ label: "Semana", usedPercent, resetsAt: "2026-12-22T10:59:00.000Z", minutes: 10080 }], extra: null });

async function world() {
  const setup = await taskFixture();
  const accounts = new DrizzleAgentAccountDao(setup.database);
  const account = await accounts.insert({ ownerUserId: setup.ownerId, hostId: HOST, provider: "claude", label: "Pessoal" });
  return { setup, accounts, account, dao: new DrizzleUsageLimitsDao(setup.database) };
}

describe("DrizzleUsageLimitsDao", () => {
  it("V-04a keeps one row per account and replaces the previous reading", async () => {
    const { setup, account, dao } = await world();
    await dao.saveRead({ hostId: HOST, provider: "claude", accountId: account.id, limits: limitsOf(18), at: READ_AT });
    await dao.saveRead({ hostId: HOST, provider: "claude", accountId: account.id, limits: limitsOf(25), at: READ_AGAIN_AT });
    const rows = await setup.database.select().from(agentUsageLimits);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ accountId: account.id, limits: limitsOf(25), readAt: READ_AGAIN_AT });
  });

  it("V-04b keeps one default-login row per host and provider", async () => {
    const { setup, dao } = await world();
    await dao.saveRead({ hostId: HOST, provider: "claude", accountId: null, limits: limitsOf(10), at: READ_AT });
    await dao.saveRead({ hostId: HOST, provider: "claude", accountId: null, limits: limitsOf(40), at: READ_AGAIN_AT });
    expect(await setup.database.select().from(agentUsageLimits)).toHaveLength(1);
    await dao.saveRead({ hostId: HOST, provider: "codex", accountId: null, limits: limitsOf(1), at: READ_AT });
    await dao.saveRead({ hostId: "host-2", provider: "claude", accountId: null, limits: limitsOf(2), at: READ_AT });
    expect(await setup.database.select().from(agentUsageLimits)).toHaveLength(3);
  });

  it("V-04c keeps the last good reading when a later attempt fails", async () => {
    const { setup, account, dao } = await world();
    await dao.saveRead({ hostId: HOST, provider: "claude", accountId: account.id, limits: limitsOf(18), at: READ_AT });
    await dao.saveFailure({ hostId: HOST, provider: "claude", accountId: account.id, failure: "O provedor não respondeu a tempo", at: FAILED_AT });
    const [row] = await setup.database.select().from(agentUsageLimits);
    expect(row).toMatchObject({ limits: limitsOf(18), readAt: READ_AT, failedAt: FAILED_AT, failure: "O provedor não respondeu a tempo" });
  });

  it("V-04d clears the failure after a new good reading", async () => {
    const { setup, account, dao } = await world();
    await dao.saveRead({ hostId: HOST, provider: "claude", accountId: account.id, limits: limitsOf(18), at: READ_AT });
    await dao.saveFailure({ hostId: HOST, provider: "claude", accountId: account.id, failure: "falhou", at: FAILED_AT });
    await dao.saveRead({ hostId: HOST, provider: "claude", accountId: account.id, limits: limitsOf(19), at: READ_AGAIN_AT });
    const [row] = await setup.database.select().from(agentUsageLimits);
    expect(row).toMatchObject({ readAt: READ_AGAIN_AT, failedAt: null, failure: null });
  });

  it("V-04e removes the limits row when the account row is deleted", async () => {
    const { setup, account, dao } = await world();
    await dao.saveRead({ hostId: HOST, provider: "claude", accountId: account.id, limits: limitsOf(18), at: READ_AT });
    await setup.database.delete(agentAccounts).where(eq(agentAccounts.id, account.id));
    expect(await setup.database.select().from(agentUsageLimits)).toHaveLength(0);
  });

  it("V-04f links each account to its own row, even after a rename or on the same subscription", async () => {
    const { setup, accounts, account, dao } = await world();
    const twin = await accounts.insert({ ownerUserId: setup.ownerId, hostId: HOST, provider: "claude", label: "Gêmea" });
    await dao.saveRead({ hostId: HOST, provider: "claude", accountId: account.id, limits: limitsOf(18), at: READ_AT });
    await dao.saveRead({ hostId: HOST, provider: "claude", accountId: twin.id, limits: limitsOf(18), at: READ_AT });
    await accounts.rename({ id: account.id, label: "Renomeada", version: account.version });
    const rows = await dao.listForOwner({ ownerId: setup.ownerId, hostId: HOST });
    expect(rows.map((row) => row.accountId).sort()).toEqual([account.id, twin.id].sort());
    expect(await dao.listForAccounts({ accountIds: [twin.id], hostId: HOST })).toEqual([expect.objectContaining({ accountId: twin.id, readAt: READ_AT })]);
  });

  it("lists the owner's active accounts plus the host's default logins only", async () => {
    const { setup, accounts, account, dao } = await world();
    const other = await accounts.insert({ ownerUserId: setup.readerId, hostId: HOST, provider: "claude", label: "Alheia" });
    const removed = await accounts.insert({ ownerUserId: setup.ownerId, hostId: HOST, provider: "codex", label: "Antiga" });
    await accounts.markRemoved({ id: removed.id, at: READ_AT });
    for (const accountId of [account.id, other.id, removed.id, null]) await dao.saveRead({ hostId: HOST, provider: accountId === removed.id ? "codex" : "claude", accountId, limits: limitsOf(5), at: READ_AT });
    await dao.saveRead({ hostId: "host-2", provider: "claude", accountId: null, limits: limitsOf(6), at: READ_AT });
    const rows = await dao.listForOwner({ ownerId: setup.ownerId, hostId: HOST });
    expect(rows.map((row) => row.accountId).sort()).toEqual([account.id, null].sort());
  });

  it("V-16a does not change the account version when limits are saved", async () => {
    const { setup, account, dao } = await world();
    await dao.saveRead({ hostId: HOST, provider: "claude", accountId: account.id, limits: limitsOf(18), at: READ_AT });
    await dao.saveFailure({ hostId: HOST, provider: "claude", accountId: account.id, failure: "falhou", at: FAILED_AT });
    const [row] = await setup.database.select({ version: agentAccounts.version }).from(agentAccounts).where(eq(agentAccounts.id, account.id));
    expect(row!.version).toBe(account.version);
  });
});
