import { describe, expect, it } from "vitest";
import { FAKE_CLI, FIXTURES_DIRECTORY } from "../../../test/fixtures/agents/fakeCliPath";
import type { AgentRun } from "../../application/agents/localAgentRunner";
import { ClaudeCodeRunner } from "./claudeCodeRunner";

const runner = new ClaudeCodeRunner({ bin: FAKE_CLI, env: { PATH: process.env.PATH, HOME: "/home/test" } });
const fixture = (name: string) => ({ mode: "fixture", file: `${FIXTURES_DIRECTORY}claude/${name}.json` });
function request(scenario: object, overrides: Partial<AgentRun> = {}): AgentRun {
  return { choice: { provider: "claude", model: "sonnet", effort: "low" }, instructions: "Seja objetivo.", prompt: JSON.stringify(scenario), images: [], outputSchema: { type: "object" }, context: { url: "http://127.0.0.1:1/mcp/e", capability: "c".repeat(40) }, timeoutMs: 10_000, signal: new AbortController().signal, ...overrides };
}

async function failureOf(promise: Promise<unknown>) {
  return promise.then(() => null, (caught: unknown) => caught as { failure: string; detail: string });
}

describe("Claude Code runner failure classification", () => {
  it("reports a missing binary naming Claude Code", async () => {
    const missing = new ClaudeCodeRunner({ bin: "/nonexistent/claude" });
    const error = await failureOf(missing.run(request({ mode: "echo" })));
    expect(error).toMatchObject({ failure: "missing_binary" });
    expect(error?.detail).toContain("Claude Code");
  });

  it("classifies signed-out and usage-limit fixtures", async () => {
    expect(await failureOf(runner.run(request(fixture("not-signed-in"))))).toMatchObject({ failure: "not_signed_in" });
    expect(await failureOf(runner.run(request(fixture("usage-limit"))))).toMatchObject({ failure: "usage_limit", detail: "Claude Code" });
  });

  it("refuses a model outside the catalog without starting the CLI", async () => {
    const choice = { provider: "claude" as const, model: "gpt-antigo", effort: "low" as const };
    expect(await failureOf(runner.run(request({ mode: "echo" }, { choice })))).toMatchObject({ failure: "model_unavailable" });
  });

  it("keeps agents free of extra directory and plugin flags", async () => {
    const { output } = await runner.run(request({ mode: "dump" }));
    expect((output as { args: string[] }).args.join(" ")).not.toMatch(/--add-dir|--plugin-dir|terminal-sessions/);
  });
});
