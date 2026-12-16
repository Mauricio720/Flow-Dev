import { afterEach, describe, expect, it } from "vitest";
import { UsageLimitsRefresher } from "../src/application/services/usage-limits/usageLimitsRefresher";
import { VIEW, recordingProbe } from "../src/application/services/usage-limits/usageLimitsRefresherSupport";
import { DrizzleAgentAccountDao } from "../src/infra/database/dao/agent-accounts/drizzleAgentAccountDao";
import { DrizzleUsageLimitsDao } from "../src/infra/database/dao/usage-limits/drizzleUsageLimitsDao";
import { agentUsageLimits } from "../src/infra/database/schema";
import { closeTaskFixture, taskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

const HOST = "host-1";
const CHECKED_AT = new Date("2026-12-16T16:00:00.000Z");

async function world() {
  const setup = await taskFixture();
  const accounts = new DrizzleAgentAccountDao(setup.database);
  const create = async (label: string, status: "logged_in" | "logged_out", hostId = HOST) => {
    const account = await accounts.insert({ ownerUserId: setup.ownerId, hostId, provider: "claude", label });
    await accounts.saveCheck({ id: account.id, status, identity: null, plan: null, checkedAt: CHECKED_AT });
    return account;
  };
  return { setup, accounts, create, limits: new DrizzleUsageLimitsDao(setup.database) };
}

describe("usage limits targets against Postgres", () => {
  it("V-03b reads only active, logged-in accounts of this host, never removed or logged-out ones", async () => {
    const { setup, accounts, create, limits } = await world();
    const active = await create("Ativa", "logged_in");
    await create("Deslogada", "logged_out");
    const removed = await create("Removida", "logged_in");
    await accounts.markRemoved({ id: removed.id, at: CHECKED_AT });
    await create("Outra máquina", "logged_in", "host-2");
    const { probe, calls } = recordingProbe();
    const home = { pathOf: ({ id }: { id: string }) => `/accounts/${id}` };
    const refresher = new UsageLimitsRefresher({ limits, home, tools: { has: async () => true }, hostId: HOST, probes: { claude: probe, codex: probe }, now: () => CHECKED_AT });
    await refresher.run();
    expect(calls).toEqual([{ provider: "claude", home: `/accounts/${active.id}` }, { provider: "claude", home: null }, { provider: "codex", home: null }]);
    const rows = await setup.database.select().from(agentUsageLimits);
    expect(rows.map((row) => [row.provider, row.accountId]).sort()).toEqual([["claude", active.id], ["claude", null], ["codex", null]].sort());
    expect(rows.map((row) => row.limits)).toEqual([VIEW, VIEW, VIEW]);
  });
});
