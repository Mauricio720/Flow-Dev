import { describe, expect, it, vi } from "vitest";
import type { RuntimeTokenTotals } from "../../application/terminal/agentSessionRuntime";
import { AgentSdkSession } from "./agentSdkSession";

const sdk = vi.hoisted(() => ({ messages: [] as unknown[] }));

vi.mock("@anthropic-ai/claude-agent-sdk", () => ({
  query: () => ({ async *[Symbol.asyncIterator]() { yield* sdk.messages; }, close: () => undefined, interrupt: async () => undefined }),
}));

const log = { info: () => undefined, error: () => undefined };
const modelUsage = {
  "claude-opus": { inputTokens: 1000, cacheReadInputTokens: 200_000, cacheCreationInputTokens: 8000, outputTokens: 3000 },
  "claude-haiku": { inputTokens: 200, cacheReadInputTokens: 50_000, cacheCreationInputTokens: 0, outputTokens: 400 },
};

async function runSession(messages: unknown[]) {
  sdk.messages = messages;
  const reported: RuntimeTokenTotals[] = [];
  const handlers = { onAssistantText: () => undefined, onHook: () => undefined, onPermission: async () => ({ behavior: "deny" as const, message: "" }), onExit: () => undefined, onTokenUsage: (totals: RuntimeTokenTotals) => reported.push(totals) };
  const session = new AgentSdkSession({ sessionId: "session-1", cwd: "/clone", contextDir: "/context", permissionMode: "ask_all", handlers, firstMessage: "oi" }, { locate: async () => "/bin/claude", env: {}, log });
  await session.close();
  return reported;
}

describe("Claude session token usage", () => {
  it("V-09a reports the summed model usage once per result message", async () => {
    const reported = await runSession([{ type: "system", subtype: "init", session_id: "claude-session" }, { type: "result", subtype: "success", modelUsage }]);
    expect(reported).toEqual([{ input: 1200, cacheRead: 250_000, cacheWrite: 8000, output: 3400 }]);
  });

  it("reports nothing for messages that are not results", async () => {
    expect(await runSession([{ type: "system", subtype: "init", session_id: "claude-session" }, { type: "assistant", message: { content: [] }, parent_tool_use_id: null }])).toEqual([]);
  });
});
