import { describe, expect, it } from "vitest";
import { sessionOf } from "@/test/execution";
import type { PlanRunView } from "./planContract";
import { idleTaskSessionIds, withoutIdleSessions } from "./idleTaskSessions";

const runIn = (state: "running" | "paused" | "completed") => ({ state, reason: null, pausedBy: null, currentItemId: "item-2", revision: 1 }) as PlanRunView;
const generator = sessionOf({ id: "generate", status: "waiting", purpose: "generate_tasks" });
const finishedItem = sessionOf({ id: "item-1", status: "waiting", purpose: "plan_item" });
const askingItem = sessionOf({ id: "item-2", status: "asking", purpose: "plan_item" });

describe("idleTaskSessionIds", () => {
  it("treats the task generator as idle once the tasks are readable", () => {
    expect(idleTaskSessionIds({ sessions: [generator], readable: true, run: null })).toEqual(["generate"]);
    expect(idleTaskSessionIds({ sessions: [generator], readable: false, run: null })).toEqual([]);
  });

  it("treats a plan session that finished its turn as idle only while the plan runs", () => {
    const sessions = [finishedItem, askingItem];
    expect(idleTaskSessionIds({ sessions, readable: true, run: runIn("running") })).toEqual(["item-1"]);
    expect(idleTaskSessionIds({ sessions, readable: true, run: runIn("paused") })).toEqual([]);
  });

  it("drops the idle sessions and keeps the ones that need the operator", () => {
    expect(withoutIdleSessions([generator, finishedItem, askingItem], ["generate", "item-1"]).map((session) => session.id)).toEqual(["item-2"]);
  });
});
