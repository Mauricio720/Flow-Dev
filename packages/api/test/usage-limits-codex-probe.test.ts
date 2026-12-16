import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import codexTwoLimits from "../src/application/services/usage-limits/fixtures/codex-two-limits.json";
import { CODEX_FAKE_SCRIPT_VARIABLE } from "../src/infra/terminal/codex/codexProcess";
import { CodexUsageLimitsProbe } from "../src/infra/usage-limits/codexUsageLimitsProbe";

const SERVER_POLL_ATTEMPTS = 500;
const SERVER_POLL_MS = 20;
const roots: string[] = [];
afterEach(async () => Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true }))));

async function fakeServer(script: Record<string, unknown>) {
  const root = await mkdtemp(join(tmpdir(), "usage-codex-"));
  roots.push(root);
  const scriptPath = join(root, "script.json");
  const files = { envRecordPath: join(root, "env.json"), recordPath: join(root, "requests.jsonl"), childPidPath: join(root, "child.pid") };
  await writeFile(scriptPath, JSON.stringify({ ...files, ...script }));
  const env = { PATH: "/bin", NODE_ENV: "test", [CODEX_FAKE_SCRIPT_VARIABLE]: scriptPath } as NodeJS.ProcessEnv;
  return { files, probe: (timer?: (fire: () => void, delay: number) => () => void) => new CodexUsageLimitsProbe({ tools: { has: async () => true, locate: async () => "/fake/codex" }, env, timer }) };
}

async function fireWhenServerIsUp(pidPath: string, fire: () => void) {
  for (let attempt = 0; attempt < SERVER_POLL_ATTEMPTS; attempt += 1) {
    if (await readFile(pidPath, "utf8").then(() => true, () => false)) break;
    await new Promise((resolve) => setTimeout(resolve, SERVER_POLL_MS));
  }
  fire();
}

function alive(pid: number) {
  try { process.kill(pid, 0); return true; } catch { return false; }
}

describe("CodexUsageLimitsProbe", () => {
  it("V-06c reads account/rateLimits/read with the account CODEX_HOME and maps the answer", async () => {
    const server = await fakeServer({ methods: ["initialize", "account/rateLimits/read"], results: { initialize: {}, "account/rateLimits/read": codexTwoLimits } });
    const view = await server.probe().read({ provider: "codex", home: "/state/agent-accounts/a1" });
    expect(view).toMatchObject({ available: true, windows: [{ label: "Janela de 5 h", usedPercent: 12 }, { label: "gpt-5-codex · Janela de 5 h" }, { label: "Semana" }] });
    expect(JSON.parse(await readFile(server.files.envRecordPath, "utf8"))).toEqual({ CODEX_HOME: "/state/agent-accounts/a1" });
    const methods = (await readFile(server.files.recordPath, "utf8")).trim().split("\n").map((line) => (JSON.parse(line) as { method: string }).method);
    expect(methods).toEqual(["initialize", "account/rateLimits/read"]);
  });

  it("V-06d fails after 20 s of silence and stops the app-server", async () => {
    const server = await fakeServer({ methods: ["initialize", "account/rateLimits/read", "never-requested"], batch: true, results: {} });
    const delays: number[] = [];
    const timer = (fire: () => void, delay: number) => { delays.push(delay); void fireWhenServerIsUp(server.files.childPidPath, fire); return () => {}; };
    await expect(server.probe(timer).read({ provider: "codex", home: null })).rejects.toThrow("O provedor não respondeu a tempo");
    expect(delays).toEqual([20_000]);
    const pid = Number(await readFile(server.files.childPidPath, "utf8"));
    expect(alive(pid)).toBe(false);
  });
});
