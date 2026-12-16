import { afterEach, describe, expect, it } from "vitest";
import { UsageLimitsRefresher } from "../src/application/services/usage-limits/usageLimitsRefresher";
import { recordingProbe } from "../src/application/services/usage-limits/usageLimitsRefresherSupport";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { HOST, READ_AT, limitsOf, limitsWorld } from "./usage-limits-router-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const ACCOUNT_COUNT = 20;
const SAMPLE_COUNT = 20;
const P95_BUDGET_MS = 300;

describe("usage limits reading cost", () => {
  it("V-15a never calls a registered probe when the page reads the limits", async () => {
    const { limits, accounts, owner, account, setup } = await limitsWorld();
    const { probe, calls } = recordingProbe();
    new UsageLimitsRefresher({ limits, home: { pathOf: ({ id }) => `/accounts/${id}` }, tools: { has: async () => true }, hostId: HOST, probes: { claude: probe, codex: probe }, now: () => READ_AT });
    await account({ label: "Pessoal", provider: "claude" });
    await owner.limits();
    await accounts.listActive({ ownerUserId: setup.ownerId, hostId: HOST });
    expect(calls).toHaveLength(0);
  });

  it("V-15b reads 20 accounts and the 2 default logins within 300 ms at p95", async () => {
    const { limits, owner, account } = await limitsWorld();
    for (let index = 0; index < ACCOUNT_COUNT; index += 1) {
      const created = await account({ label: `Conta ${index}`, provider: index % 2 === 0 ? "claude" : "codex" });
      await limits.saveRead({ hostId: HOST, provider: created.provider, accountId: created.id, limits: limitsOf(index), at: READ_AT });
    }
    for (const provider of ["claude", "codex"] as const) await limits.saveRead({ hostId: HOST, provider, accountId: null, limits: limitsOf(1), at: READ_AT });
    const durations: number[] = [];
    for (let sample = 0; sample < SAMPLE_COUNT; sample += 1) {
      const startedAt = performance.now();
      const result = await owner.limits();
      durations.push(performance.now() - startedAt);
      expect(result.accounts).toHaveLength(ACCOUNT_COUNT);
    }
    const p95 = durations.sort((left, right) => left - right)[Math.ceil(SAMPLE_COUNT * 0.95) - 1]!;
    expect(p95).toBeLessThanOrEqual(P95_BUDGET_MS);
  });
});
