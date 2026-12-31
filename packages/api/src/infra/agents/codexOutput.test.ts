import { describe, expect, it } from "vitest";
import { interpretCodex, isCodexComplete } from "./codexOutput";

const line = (event: object) => `${JSON.stringify(event)}\n`;
const consulted = line({ type: "item.completed", item: { type: "mcp_tool_call", result: "o evento turn.completed encerra a rodada" } });

describe("codex output", () => {
  it.each([{ type: "turn.completed" }, { type: "turn.failed" }, { type: "error", message: "401 Unauthorized" }])("ends with %j", (event) => {
    expect(isCodexComplete(consulted + line(event))).toBe(true);
  });

  it("keeps waiting when only a consulted file mentions the end of the turn", () => {
    expect(isCodexComplete("")).toBe(false);
    expect(isCodexComplete(line({ type: "turn.started" }))).toBe(false);
    expect(isCodexComplete(consulted)).toBe(false);
  });

  it("reads the last message after large consultations", () => {
    const answer = line({ type: "item.completed", item: { type: "agent_message", text: '{"ok":true}' } });
    expect(interpretCodex({ stdout: consulted.repeat(5_000) + answer + line({ type: "turn.completed" }), stderr: "", exitCode: 0 })).toEqual({ ok: true });
  });
});
