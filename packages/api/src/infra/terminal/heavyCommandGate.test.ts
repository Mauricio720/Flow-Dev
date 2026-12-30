import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeavyCommandGate } from "./heavyCommandGate";
import { withHeavyCommandHooks, withoutSlotWhileAsking } from "./heavyCommandHooks";

const HEAVY = { command: "pnpm typecheck" };
const log = { info: vi.fn(), error: vi.fn() };
const signal = new AbortController().signal;
let directory: string;

beforeEach(async () => { directory = await mkdtemp(join(tmpdir(), "heavy-gate-")); });
afterEach(async () => { await rm(directory, { recursive: true, force: true }); vi.clearAllMocks(); });

const gateOf = (sessionId: string) => new HeavyCommandGate({ pool: { directory, limit: 1 }, sessionId, log, pollMs: 5 });
const busy = async () => (await readdir(directory)).length;

describe("HeavyCommandGate", () => {
  it("holds the command of another session until this one finishes, and ignores light commands", async () => {
    const [first, second] = [gateOf("s1"), gateOf("s2")];
    await first.enter("t1", HEAVY, signal);
    await second.enter("t2", { command: "git status" }, signal);
    let entered = false;
    const waiting = second.enter("t3", HEAVY, signal).then(() => { entered = true; });
    await vi.waitFor(() => expect(log.info).toHaveBeenCalledWith("heavy_command_waiting", { sessionId: "s2" }));
    expect(entered).toBe(false);
    await first.finish("t1", {});
    await waiting;
    expect(await busy()).toBe(1);
  });

  it("keeps the slot of a background command until its task ends", async () => {
    const gate = gateOf("s1");
    await gate.enter("t1", HEAVY, signal);
    await gate.finish("t1", { backgroundTaskId: "task-1" });
    await gate.leaveForeground();
    expect(await busy()).toBe(1);
    gate.observe({ type: "system", subtype: "task_notification", task_id: "task-1" } as never);
    await vi.waitFor(async () => expect(await busy()).toBe(0));
  });

  it("releases everything when the session closes, even a command still waiting", async () => {
    const [first, second] = [gateOf("s1"), gateOf("s2")];
    await first.enter("t1", HEAVY, signal);
    const waiting = second.enter("t2", HEAVY, signal);
    await second.close();
    await waiting;
    await first.close();
    expect(await busy()).toBe(0);
  });

  it("does not hold a slot while the person decides on the permission", async () => {
    const gate = gateOf("s1");
    const options = { toolUseID: "t1", signal } as never;
    await gate.enter("t1", HEAVY, signal);
    const seen: number[] = [];
    const allow = withoutSlotWhileAsking(async (_tool, input) => { seen.push(await busy()); return { behavior: "allow", updatedInput: input }; }, gate);
    await allow("Bash", HEAVY, options);
    expect([...seen, await busy()]).toEqual([0, 1]);
    await withoutSlotWhileAsking(async () => ({ behavior: "deny", message: "" }), gate)("Bash", HEAVY, options);
    expect(await busy()).toBe(0);
  });

  it("takes the slot before the tool and frees it on success, failure and stop", async () => {
    const hooks = withHeavyCommandHooks({}, gateOf("s1"))!;
    const fire = (event: "PreToolUse" | "PostToolUse" | "PostToolUseFailure" | "Stop", extra = {}) => hooks[event]![0]!.hooks[0]!({ hook_event_name: event, tool_use_id: "t1", tool_input: HEAVY, ...extra } as never, "t1", { signal });
    for (const end of ["PostToolUse", "PostToolUseFailure", "Stop"] as const) {
      expect(await fire("PreToolUse")).toEqual({});
      expect(await busy()).toBe(1);
      await fire(end);
      expect(await busy()).toBe(0);
    }
  });
});
