import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { RuntimeHandlers } from "../src/application/terminal/agentSessionRuntime";
import { CodexAppServerRuntime } from "../src/infra/terminal/codex/codexAppServerRuntime";
import { CODEX_FAKE_SCRIPT_VARIABLE, CodexProcess } from "../src/infra/terminal/codex/codexProcess";

const folders: string[] = [];
afterEach(async () => Promise.all(folders.splice(0).map((folder) => rm(folder, { recursive: true, force: true }))));

type TurnCall = { params: { threadId: string; model?: string; effort?: string; input: Array<{ text?: string }> } };

async function waitForTurns(path: string, count: number): Promise<TurnCall[]> {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const calls = (await readFile(path, "utf8").catch(() => "")).split("\n").filter((line) => line.includes('"method":"turn/start"'));
    if (calls.length >= count) return calls.map((line) => JSON.parse(line) as TurnCall);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error(`Codex did not start turn ${count}`);
}

async function codexWithTwoTurns() {
  const root = await mkdtemp(join(tmpdir(), "codex-choice-"));
  folders.push(root);
  const contextDir = join(root, "context");
  await mkdir(join(contextDir, "skills"), { recursive: true });
  const recordPath = join(root, "requests.jsonl");
  const scriptPath = join(root, "script.json");
  await writeFile(scriptPath, JSON.stringify({ methods: ["initialize", "skills/extraRoots/set", "thread/start", "turn/start"], recordPath, notificationsByMethod: { "turn/start": [{ jsonrpc: "2.0", method: "turn/completed", params: { threadId: "thread-1" } }] }, results: { initialize: {}, "skills/extraRoots/set": {}, "thread/start": { thread: { id: "thread-1" } }, "turn/start": { turn: { id: "turn-1" } } } }));
  const handlers: RuntimeHandlers = { onAssistantText: () => undefined, onHook: () => undefined, onPermission: async () => ({ behavior: "deny", message: "" }), onExit: () => undefined };
  const codexProcess = new CodexProcess({ locate: async () => null, has: async () => false }, { ...process.env, NODE_ENV: "test", [CODEX_FAKE_SCRIPT_VARIABLE]: scriptPath });
  const probe = { read: async () => ({ available: true, reason: null, version: "0.159.3", refreshedAt: new Date().toISOString(), models: [{ id: "model-1", label: "Model 1", isDefault: true, efforts: ["high"], defaultEffort: "high" }, { id: "model-2", label: "Model 2", isDefault: false, efforts: ["low"], defaultEffort: "low" }] }) };
  const handle = new CodexAppServerRuntime({ process: codexProcess, probe, log: { info: () => undefined, error: () => undefined } }).start({ sessionId: "s-choice", cwd: root, prompt: "Start", contextDir, permissionMode: "ask_all", model: "model-1", effort: "high", handlers });
  return { handle, recordPath };
}

describe("Codex turn choice", () => {
  it("V-08c sends the new model and effort in the next turn/start of the same thread", async () => {
    const { handle, recordPath } = await codexWithTwoTurns();
    await waitForTurns(recordPath, 1);
    await expect(handle.applyChoice!({ model: "model-2", effort: "low" })).resolves.toBe(true);
    await expect(handle.applyChoice!({ model: "model-2", effort: "low" })).resolves.toBe(false);
    handle.push("Confirmada");
    const turns = await waitForTurns(recordPath, 2);
    expect(turns.map((turn) => [turn.params.threadId, turn.params.model, turn.params.effort])).toEqual([["thread-1", "model-1", "high"], ["thread-1", "model-2", "low"]]);
    expect(turns[1]!.params.input[0]!.text).toBe("Confirmada");
    await handle.close();
  });
});
