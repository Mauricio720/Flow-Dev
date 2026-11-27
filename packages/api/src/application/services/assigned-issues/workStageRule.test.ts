import { describe, expect, it } from "vitest";
import { workProgressOf, workStageOf } from "./workStageRule";
import type { WorkProgressFacts } from "./workProgressContracts";

function facts(patch: Partial<WorkProgressFacts> = {}): WorkProgressFacts {
  return { route: null, planningStatus: null, review: null, latestSession: null, hasActiveSession: false, taskSet: null, hasSpec: false, ...patch };
}

const stage = (input: WorkProgressFacts) => workStageOf(input);

describe("workStageOf", () => {
  it("prioritizes an open review over sessions, tasks and spec", () => {
    expect(stage(facts({ review: { round: 2, state: "reviewing", reviewer: "codex", executor: "claude", needsAnswer: false }, latestSession: { agent: "claude", status: "running" }, hasActiveSession: true, taskSet: { readable: true, completed: 7, total: 7 }, hasSpec: true }))).toEqual({ stage: "review", stageState: "current" });
  });

  it.each([
    ["executing", false, "current"], ["caveats", false, "yours"], ["failed", false, "failed"], ["reviewing", true, "yours"],
  ] as const)("maps review %s with needsAnswer=%s to %s", (state, needsAnswer, stageState) => {
    expect(stage(facts({ review: { round: 1, state, reviewer: "codex", executor: "claude", needsAnswer } }))).toEqual({ stage: "review", stageState });
  });

  it.each([
    ["opening", "current"], ["running", "current"], ["waiting", "yours"], ["asking", "yours"], ["interrupted", "yours"], ["unconfirmed", "failed"],
  ] as const)("maps active session %s to %s", (status, stageState) => {
    expect(stage(facts({ latestSession: { agent: "claude", status }, hasActiveSession: true, taskSet: { readable: true, completed: 7, total: 7 }, hasSpec: true }))).toEqual({ stage: "execution", stageState });
  });

  it("uses the latest ended session when another session remains active", () => {
    expect(stage(facts({ latestSession: { agent: "codex", status: "ended" }, hasActiveSession: true }))).toEqual({ stage: "execution", stageState: "done" });
  });

  it("keeps empty or unreadable task sets current and exposes null for unreadable sets", () => {
    const empty = facts({ taskSet: { readable: true, completed: 0, total: 0 } });
    const unreadable = facts({ taskSet: { readable: false } });
    expect(stage(empty)).toEqual({ stage: "tasks", stageState: "current" });
    expect(stage(facts({ taskSet: { readable: true, completed: 3, total: 7 } }))).toEqual({ stage: "tasks", stageState: "current" });
    expect(stage(facts({ taskSet: { readable: true, completed: 7, total: 7 } }))).toEqual({ stage: "tasks", stageState: "done" });
    expect(workProgressOf(unreadable).tasks).toBeNull();
  });

  it("uses spec before ended sessions and planning when no tasks exist", () => {
    expect(stage(facts({ hasSpec: true }))).toEqual({ stage: "spec", stageState: "done" });
    expect(stage(facts({ latestSession: { agent: "claude", status: "ended" } }))).toEqual({ stage: "execution", stageState: "done" });
    expect(stage(facts({ latestSession: { agent: "codex", status: "launch_failed" } }))).toEqual({ stage: "execution", stageState: "failed" });
  });

  it.each([
    ["in_progress", "current"], ["awaiting", "yours"], ["review", "yours"], ["failed", "failed"], ["approved", "done"], [null, "pending"], ["other", "pending"],
  ] as const)("maps planning status %s to %s", (planningStatus, stageState) => {
    expect(stage(facts({ planningStatus }))).toEqual({ stage: "planning", stageState });
  });

  it.each(["approved", "accepted", "stopped"] as const)("does not let closed review %s override later work", (state) => {
    expect(stage(facts({ review: { round: 2, state, reviewer: "codex", executor: "claude", needsAnswer: false }, latestSession: { agent: "claude", status: "running" }, hasActiveSession: true }))).toEqual({ stage: "execution", stageState: "current" });
    expect(stage(facts({ review: { round: 2, state, reviewer: "codex", executor: "claude", needsAnswer: false } }))).toEqual({ stage: "planning", stageState: "pending" });
  });
});
