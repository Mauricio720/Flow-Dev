import { afterEach, describe, expect, it, vi } from "vitest";
import type { RuntimeTokenTotals } from "../src/application/terminal/agentSessionRuntime";
import { scriptedCodexRuntime } from "./support/codexRuntimeHarness";
import { callbacks, cleanupCodexFolders, setup, writeTurnScript } from "./support/codexRuntimeFixture";

afterEach(cleanupCodexFolders);

const USAGE = { total: { totalTokens: 11_900, inputTokens: 10_000, cachedInputTokens: 7000, cacheWriteInputTokens: 1000, outputTokens: 900, reasoningOutputTokens: 300 }, last: {}, modelContextWindow: null };
const MAIN_THREAD_TOTALS: RuntimeTokenTotals = { input: 2000, cacheRead: 7000, cacheWrite: 1000, output: 900 };
const usageNotification = (threadId: string) => ({ jsonrpc: "2.0" as const, method: "thread/tokenUsage/updated", params: { threadId, turnId: "turn-1", tokenUsage: USAGE } });
const closing = [{ jsonrpc: "2.0" as const, method: "item/completed", params: { threadId: "thread-1", item: { type: "agentMessage", text: "spec pronta" } } }, { jsonrpc: "2.0" as const, method: "turn/completed", params: { threadId: "thread-1" } }];

async function runWith(notifications: ReturnType<typeof usageNotification>[]) {
  const files = await setup();
  await writeTurnScript(files, [...notifications, ...closing]);
  const observed = callbacks();
  const usage = vi.fn();
  const handle = scriptedCodexRuntime(files.scriptPath).start({ sessionId: "session-1", cwd: files.root, prompt: "Start", contextDir: files.contextDir, permissionMode: "ask_all", model: "model-1", effort: "high", handlers: { ...observed.handlers, onTokenUsage: usage } });
  await vi.waitFor(() => expect(observed.messages).toEqual(["spec pronta"]));
  await handle.close();
  return usage;
}

describe("Codex runtime token usage", () => {
  it("V-09b reports the totals of thread/tokenUsage/updated from the main thread", async () => {
    const usage = await runWith([usageNotification("thread-1")]);
    expect(usage).toHaveBeenCalledTimes(1);
    expect(usage).toHaveBeenCalledWith(MAIN_THREAD_TOTALS);
  });

  it("V-09c ignores the token usage of another thread", async () => {
    const usage = await runWith([usageNotification("thread-subagent")]);
    expect(usage).not.toHaveBeenCalled();
  });
});
