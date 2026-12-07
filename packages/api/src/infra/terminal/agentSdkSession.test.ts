import { describe, expect, it, vi } from "vitest";
import { SessionHandlerFactory } from "../../application/services/terminal/sessionHandlers";
import { AgentSdkSession } from "./agentSdkSession";

const sdk = vi.hoisted(() => ({ messages: [] as unknown[], calls: [] as unknown[][], queries: 0, setModel: async (_model?: string) => undefined as void, hold: null as Promise<void> | null }));

vi.mock("@anthropic-ai/claude-agent-sdk", () => ({
  query: () => {
    sdk.queries += 1;
    return { async *[Symbol.asyncIterator]() { yield* sdk.messages; if (sdk.hold) await sdk.hold; }, close: () => undefined, interrupt: async () => undefined, setModel: async (model?: string) => { sdk.calls.push(["setModel", model]); await sdk.setModel(model); sdk.calls.push(["setModel:done"]); }, applyFlagSettings: async (settings: unknown) => { sdk.calls.push(["applyFlagSettings", settings]); } };
  },
}));

const SESSION_ID = "session-1";
const log = { info: () => undefined, error: () => undefined };
const init = (version?: string) => ({ type: "system", subtype: "init", session_id: "claude-session", claude_code_version: version });

async function runSession(messages: unknown[]) {
  sdk.messages = messages;
  const versions: Array<[string, string]> = [];
  const recorder = { text: async () => undefined, hook: async () => undefined };
  const factory = new SessionHandlerFactory({ recorder: recorder as never, permissions: {} as never, onExit: async () => undefined, onAgentVersion: async (id, version) => { versions.push([id, version]); }, log });
  const handlers = factory.handlersFor({ id: SESSION_ID } as never);
  const session = new AgentSdkSession({ sessionId: SESSION_ID, cwd: "/clone", contextDir: "/context", permissionMode: "ask_all", handlers, firstMessage: "oi" }, { locate: async () => "/bin/claude", env: {}, log });
  await session.close();
  await factory.flush();
  return versions;
}

describe("Claude session agent version", () => {
  it("records the Claude Code version once from system/init", async () => {
    await expect(runSession([init("2.1.3"), init("9.9.9")])).resolves.toEqual([[SESSION_ID, "2.1.3"]]);
  });

  it("records nothing when the init message carries no version", async () => {
    await expect(runSession([init()])).resolves.toEqual([]);
  });
});

describe("Claude session choice", () => {
  async function liveSession() {
    let release = () => undefined as void;
    sdk.hold = new Promise((resolve) => { release = resolve; });
    Object.assign(sdk, { messages: [init("2.1.3")], calls: [], queries: 0 });
    const handlers = { onAssistantText: () => undefined, onHook: () => undefined, onPermission: async () => ({ behavior: "deny" as const, message: "" }), onExit: () => undefined };
    const session = new AgentSdkSession({ sessionId: SESSION_ID, cwd: "/clone", contextDir: "/context", permissionMode: "ask_all", handlers, firstMessage: "oi", model: "opus", effort: "max" }, { locate: async () => "/bin/claude", env: {}, log });
    await vi.waitFor(() => expect(sdk.queries).toBe(1));
    return { session, release };
  }

  it("V-08a resolves only after setModel and applyFlagSettings finished, and skips an unchanged choice", async () => {
    let finishModel = () => undefined as void;
    sdk.setModel = () => new Promise<void>((resolve) => { finishModel = resolve; });
    const { session, release } = await liveSession();
    let applied: boolean | null = null;
    const pending = session.applyChoice({ model: "sonnet", effort: "high" }).then((result) => { applied = result; });
    await vi.waitFor(() => expect(sdk.calls).toEqual([["setModel", "sonnet"]]));
    expect(applied).toBeNull();
    finishModel();
    await pending;
    expect(applied).toBe(true);
    expect(sdk.calls).toEqual([["setModel", "sonnet"], ["setModel:done"], ["applyFlagSettings", { effortLevel: "high" }]]);
    await expect(session.applyChoice({ model: "sonnet", effort: "high" })).resolves.toBe(false);
    expect(sdk.calls).toHaveLength(3);
    release();
    await session.close();
  });

  it("V-08b propagates a rejected model change and keeps the previous choice", async () => {
    sdk.setModel = async () => { throw new Error("modelo recusado"); };
    const { session, release } = await liveSession();
    await expect(session.applyChoice({ model: "sonnet", effort: "high" })).rejects.toThrow("modelo recusado");
    expect(sdk.calls).toEqual([["setModel", "sonnet"]]);
    sdk.setModel = async () => undefined;
    await expect(session.applyChoice({ model: "sonnet", effort: "high" })).resolves.toBe(true);
    release();
    await session.close();
  });
});

describe("Claude session usage limit", () => {
  it("shows the limit text and ends the session as interrupted by the limit after the agent spoke", async () => {
    Object.assign(sdk, { hold: new Promise(() => undefined), queries: 0 });
    const said = (text: string) => ({ type: "assistant", parent_tool_use_id: null, message: { content: [{ type: "text", text }] } });
    sdk.messages = [init("2.1.3"), said("trabalhando"), { ...said("You've hit your 5-hour limit"), error: "rate_limit" }];
    const texts: string[] = [];
    const exits: unknown[] = [];
    const handlers = { onAssistantText: (text: string) => texts.push(text), onHook: () => undefined, onPermission: async () => ({ behavior: "deny" as const, message: "" }), onExit: (exit: unknown) => exits.push(exit) };
    new AgentSdkSession({ sessionId: SESSION_ID, cwd: "/clone", contextDir: "/context", permissionMode: "ask_all", handlers, firstMessage: "oi" }, { locate: async () => "/bin/claude", env: {}, log });
    await vi.waitFor(() => expect(exits).toEqual([{ kind: "crashed", detail: "You've hit your 5-hour limit", limit: true }]));
    expect(texts).toEqual(["trabalhando", "You've hit your 5-hour limit"]);
    sdk.hold = null;
  });
});
