import { describe, expect, it } from "vitest";
import { UsageLimitsReadError } from "../../usage-limits/usageLimitsProbe";
import { VIEW, buildRefresher, recordingProbe } from "./usageLimitsRefresherSupport";

const ACCOUNTS = [{ id: "a1", provider: "claude" as const }, { id: "a2", provider: "codex" as const }];

describe("UsageLimitsRefresher cycle", () => {
  it("V-03a reads each logged-in account and both default logins, one at a time", async () => {
    const { probe, calls, state } = recordingProbe(async () => { await new Promise((resolve) => setTimeout(resolve, 5)); return VIEW; });
    const { refresher, reads } = buildRefresher({ accounts: ACCOUNTS, probe });
    await refresher.run();
    expect(calls).toEqual([{ provider: "claude", home: "/accounts/a1" }, { provider: "codex", home: "/accounts/a2" }, { provider: "claude", home: null }, { provider: "codex", home: null }]);
    expect(state.maxOpen).toBe(1);
    expect(reads).toEqual([{ provider: "claude", accountId: "a1" }, { provider: "codex", accountId: "a2" }, { provider: "claude", accountId: null }, { provider: "codex", accountId: null }]);
  });

  it("V-03c skips the accounts and the default login of a provider that is not installed", async () => {
    const { probe, calls } = recordingProbe();
    const { refresher, reads, failures } = buildRefresher({ accounts: ACCOUNTS, probe, missing: ["codex"] });
    await refresher.run();
    expect(calls.map((call) => call.provider)).toEqual(["claude", "claude"]);
    expect(reads).toHaveLength(2);
    expect(failures).toEqual([]);
  });

  it("V-03d records the failure of one account and still reads the others without rejecting", async () => {
    const { probe } = recordingProbe(async (call) => { if (call.home === "/accounts/a1") throw new UsageLimitsReadError("O provedor não respondeu a tempo"); return VIEW; });
    const { refresher, reads, failures } = buildRefresher({ accounts: ACCOUNTS, probe });
    await expect(refresher.run()).resolves.toBeUndefined();
    expect(failures).toEqual([{ provider: "claude", accountId: "a1", failure: "O provedor não respondeu a tempo" }]);
    expect(reads).toHaveLength(3);
  });

  it("stores a generic reason, never the raw error text, for unexpected failures", async () => {
    const { probe } = recordingProbe(async () => { throw new Error("spawn /home/ana/.local/bin/claude ENOENT"); });
    const { refresher, failures, logs } = buildRefresher({ accounts: [], probe });
    await refresher.run();
    expect(failures.map((failure) => failure.failure)).toEqual(["Não foi possível ler os limites", "Não foi possível ler os limites"]);
    expect(JSON.stringify(logs)).not.toContain("/home/ana");
  });
});

describe("UsageLimitsRefresher overlap and logs", () => {
  it("V-03e leaves a second run without opening a CLI while the first one is still running", async () => {
    let release = () => {};
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const { probe, calls } = recordingProbe(async () => { await gate; return VIEW; });
    const { refresher, logs } = buildRefresher({ accounts: [], probe });
    const first = refresher.run();
    await new Promise((resolve) => setTimeout(resolve, 5));
    await refresher.run();
    expect(calls).toHaveLength(1);
    expect(logs.filter((entry) => entry.event === "usage-limits-cycle")).toEqual([{ event: "usage-limits-cycle", fields: { count: 0, ms: 0, skipped: true } }]);
    release();
    await first;
    expect(logs.filter((entry) => entry.event === "usage-limits-cycle").at(-1)!.fields).toMatchObject({ count: 2, skipped: false });
  });

  it("V-03f logs only the internal id, provider, result, duration and reason", async () => {
    const { probe } = recordingProbe(async (call) => { if (call.provider === "codex") throw new UsageLimitsReadError("Formato de resposta não reconhecido"); return VIEW; });
    const { refresher, logs } = buildRefresher({ accounts: [{ id: "a1", provider: "claude" }], probe });
    await refresher.run();
    const entries = logs.filter((entry) => entry.event === "usage-limits").map((entry) => entry.fields);
    expect(entries).toEqual([{ accountId: "a1", provider: "claude", ok: true, ms: 100 }, { accountId: "default", provider: "claude", ok: true, ms: 100 }, { accountId: "default", provider: "codex", ok: false, ms: 100, reason: "Formato de resposta não reconhecido" }]);
  });
});
