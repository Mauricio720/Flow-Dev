import type { SDKMessage } from "@anthropic-ai/claude-agent-sdk";
import { describe, expect, it } from "vitest";
import { assistantErrorExit, initAgentInfo, resultTokenTotals } from "./agentSdkMessages";

const LIMIT_TEXT = "You've hit your 5-hour limit · resets 11pm (America/Sao_Paulo)";

function assistantError(error: string, text: string) {
  return { type: "assistant", error, parent_tool_use_id: null, message: { content: [{ type: "text", text }] } } as unknown as SDKMessage;
}

describe("Claude init metadata", () => {
  it("exposes the CLI version from system/init, a null version when absent, and nothing for other messages", () => {
    const init = { type: "system", subtype: "init", session_id: "session", claude_code_version: "2.1.3" } as SDKMessage;
    const other = { type: "assistant", message: { content: [] } } as unknown as SDKMessage;
    expect(initAgentInfo(init)).toEqual({ version: "2.1.3" });
    expect(initAgentInfo(other)).toBeNull();
    expect(initAgentInfo({ type: "system", subtype: "init", session_id: "s" } as SDKMessage)).toEqual({ version: null });
  });
});

describe("Claude assistant errors", () => {
  it("ends a session that already spoke when the usage limit is hit", () => {
    expect(assistantErrorExit(assistantError("rate_limit", LIMIT_TEXT), true)).toEqual({ kind: "crashed", detail: LIMIT_TEXT, limit: true });
  });

  it("fails the launch when the usage limit is hit before the first answer", () => {
    expect(assistantErrorExit(assistantError("rate_limit", LIMIT_TEXT), false)).toEqual({ kind: "failed", detail: LIMIT_TEXT, limit: true });
  });

  it("fails only the launch on a blocking account error and ignores transient errors", () => {
    expect(assistantErrorExit(assistantError("billing_error", "sem crédito"), false)).toEqual({ kind: "failed", detail: "sem crédito" });
    expect(assistantErrorExit(assistantError("billing_error", "sem crédito"), true)).toBeNull();
    expect(assistantErrorExit(assistantError("server_error", "erro"), true)).toBeNull();
  });
});

describe("Claude result token totals", () => {
  it("sums the model usage of a result and ignores every other message", () => {
    const result = { type: "result", subtype: "success", modelUsage: { a: { inputTokens: 5, cacheReadInputTokens: 6, cacheCreationInputTokens: 7, outputTokens: 8 } } } as unknown as SDKMessage;
    expect(resultTokenTotals(result)).toEqual({ input: 5, cacheRead: 6, cacheWrite: 7, output: 8 });
    expect(resultTokenTotals(assistantError("server_error", "erro"))).toBeNull();
  });
});
