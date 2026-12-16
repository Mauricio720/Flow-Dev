import { describe, expect, it, vi } from "vitest";
import type { query } from "@anthropic-ai/claude-agent-sdk";
import { ClaudeUsageLimitsProbe } from "../src/infra/usage-limits/claudeUsageLimitsProbe";
import claudePro from "../src/application/services/usage-limits/fixtures/claude-pro.json";

type QueryInput = Parameters<typeof query>[0];

function fakeQuery(usage: unknown) {
  const calls: QueryInput[] = [];
  const close = vi.fn();
  const requestUsage = vi.fn(async () => usage);
  const fake = ((input: QueryInput) => { calls.push(input); return { usage_EXPERIMENTAL_MAY_CHANGE_DO_NOT_RELY_ON_THIS_API_YET: requestUsage, close }; }) as unknown as typeof query;
  return { fake, calls, close, requestUsage };
}

function probeWith(stub: ReturnType<typeof fakeQuery>, env: NodeJS.ProcessEnv = { PATH: "/bin" }) {
  return new ClaudeUsageLimitsProbe({ locate: async () => "/bin/claude", env, query: stub.fake });
}

describe("ClaudeUsageLimitsProbe", () => {
  it("V-06a asks for usage without sending a message, persisting a session, loading settings or enabling tools", async () => {
    const stub = fakeQuery(claudePro);
    const view = await probeWith(stub).read({ provider: "claude", home: null });
    expect(view).toMatchObject({ available: true, windows: [{ label: "Janela de 5 h", usedPercent: 14 }, { label: "Semana", usedPercent: 18 }] });
    expect(stub.requestUsage).toHaveBeenCalledWith({ skipBehaviors: true });
    expect(stub.calls[0]!.options).toMatchObject({ persistSession: false, settingSources: [], tools: [], pathToClaudeCodeExecutable: "/bin/claude" });
    const prompt = stub.calls[0]!.prompt as AsyncIterable<unknown>;
    const first = await Promise.race([prompt[Symbol.asyncIterator]().next(), Promise.resolve("no message")]);
    expect(first).toBe("no message");
    expect(stub.close).toHaveBeenCalledTimes(1);
  });

  it("V-06b passes the account home as CLAUDE_CONFIG_DIR and leaves it unset for the default login", async () => {
    const withHome = fakeQuery(claudePro);
    await probeWith(withHome).read({ provider: "claude", home: "/x" });
    expect(withHome.calls[0]!.options!.env).toMatchObject({ CLAUDE_CONFIG_DIR: "/x", PATH: "/bin" });
    const withoutHome = fakeQuery(claudePro);
    await probeWith(withoutHome).read({ provider: "claude", home: null });
    expect(withoutHome.calls[0]!.options!.env).not.toHaveProperty("CLAUDE_CONFIG_DIR");
  });

  it("V-06e fails with the format message when the answer has none of the expected fields", async () => {
    const stub = fakeQuery({ session: {}, novo: true });
    await expect(probeWith(stub).read({ provider: "claude", home: null })).rejects.toThrow("Formato de resposta não reconhecido");
    expect(stub.close).toHaveBeenCalledTimes(1);
  });

  it("fails clearly when the Claude Code executable is missing", async () => {
    const stub = fakeQuery(claudePro);
    const probe = new ClaudeUsageLimitsProbe({ locate: async () => null, env: {}, query: stub.fake });
    await expect(probe.read({ provider: "claude", home: null })).rejects.toThrow("Claude Code não encontrado nesta máquina");
    expect(stub.calls).toHaveLength(0);
  });

  it("closes the session and reports a timeout when the provider never answers", async () => {
    const stub = fakeQuery(null);
    stub.requestUsage.mockReturnValue(new Promise(() => {}));
    const delays: number[] = [];
    const timer = (fire: () => void, delayMs: number) => { delays.push(delayMs); queueMicrotask(fire); return () => {}; };
    const probe = new ClaudeUsageLimitsProbe({ locate: async () => "/bin/claude", env: {}, query: stub.fake, timer });
    await expect(probe.read({ provider: "claude", home: null })).rejects.toThrow("O provedor não respondeu a tempo");
    expect(delays).toEqual([20_000]);
    expect(stub.close).toHaveBeenCalledTimes(1);
  });
});
