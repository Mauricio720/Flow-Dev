import { describe, expect, it, vi } from "vitest";
import { applySessionSignal } from "../../../application/services/terminal/sessionSignals";
import type { HookPayload, RuntimeStartInput } from "../../../application/terminal/agentSessionRuntime";
import type { TerminalSessionStatus } from "../../../application/terminal/terminalSessionStatus";
import { handleCodexNotification } from "./codexSessionEvents";
import { CodexTurnQueue } from "./codexTurnQueue";
import type { ThreadNotification } from "./protocol/codexMethods";

const THREAD_ID = "thread-1";
const FIRST_TURN = "turn-1";
const SECOND_TURN = "turn-2";
const STOP_HOOK = "Stop";

function harness() {
  const turns = new CodexTurnQueue();
  const hooks: HookPayload[] = [];
  const onAssistantText = vi.fn();
  const sendTurn = vi.fn();
  const input = { handlers: { onHook: (hook: HookPayload) => hooks.push(hook), onAssistantText } } as unknown as RuntimeStartInput;
  const notify = (method: string, params: object) => handleCodexNotification({ input, method, params: { threadId: THREAD_ID, ...params } as ThreadNotification, threadId: THREAD_ID, turns, sendTurn });
  const command = (turnId: string) => notify("item/completed", { turnId, item: { type: "commandExecution", id: "item-1", command: "git diff --stat" } });
  const completeTurn = (id: string) => notify("turn/completed", { turn: { id, status: "completed" } });
  const status = () => hooks.reduce<TerminalSessionStatus>((current, hook) => applySessionSignal(current, hook.hook_event_name === STOP_HOOK ? "turn_ended" : "work") ?? current, "running");
  return { turns, hooks, onAssistantText, notify, command, completeTurn, status };
}

describe("handleCodexNotification", () => {
  it("keeps the session waiting when a command is reported after its turn completed", () => {
    const session = harness();
    session.command(FIRST_TURN);
    session.completeTurn(FIRST_TURN);
    session.command(FIRST_TURN);
    expect(session.hooks.map((hook) => hook.hook_event_name)).toEqual(["PostToolUse", STOP_HOOK]);
    expect(session.status()).toBe("waiting");
  });

  it("reports the commands of the next turn as work", () => {
    const session = harness();
    session.completeTurn(FIRST_TURN);
    session.turns.enqueue("continue");
    session.command(SECOND_TURN);
    expect(session.status()).toBe("running");
  });

  it("keeps the agent text that arrives after the turn completed", () => {
    const session = harness();
    session.completeTurn(FIRST_TURN);
    session.notify("item/completed", { turnId: FIRST_TURN, item: { type: "agentMessage", id: "item-2", text: "Pronto" } });
    expect(session.onAssistantText).toHaveBeenCalledWith("Pronto");
  });
});
