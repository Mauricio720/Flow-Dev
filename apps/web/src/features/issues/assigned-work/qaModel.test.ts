import { describe, expect, it } from "vitest";
import { qaCycleOf, qaOf, qaRoundOf } from "@/test/qa";
import { defaultQaRound, planKeyOf, qaActions, qaCanStart, qaShouldPoll, qaTabState, qaTabVisible } from "./qaModel";
import type { QaState } from "./qaContract";

describe("qaTabState", () => {
  it.each([
    [null, "pending"],
    [{ state: "reviewing" }, "current"],
    [{ state: "executing" }, "current"],
    [{ state: "reviewing", needsAnswer: true }, "yours"],
    [{ state: "caveats" }, "yours"],
    [{ state: "failed" }, "failed"],
    [{ state: "approved" }, "done"],
    [{ state: "accepted" }, "done"],
    [{ state: "stopped" }, "pending"],
    [{ state: "stopped", needsAnswer: true }, "pending"],
  ] as const)("V-10k maps %j to %s", (patch, expected) => {
    expect(qaTabState(patch === null ? null : qaCycleOf({ ...patch }))).toBe(expected);
  });
});

describe("qa model rules", () => {
  it("V-10i shows the tab with an approved review or any earlier QA, and only then", () => {
    expect(qaTabVisible({ cycle: null, reviewApproved: false })).toBe(false);
    expect(qaTabVisible({ cycle: null, reviewApproved: true })).toBe(true);
    expect(qaTabVisible({ cycle: qaCycleOf({ state: "approved" }), reviewApproved: false })).toBe(true);
  });

  it.each([
    ["reviewing", ["stop"]], ["executing", ["stop"]], ["caveats", ["accept", "fix"]], ["failed", ["retry", "stop"]],
    ["approved", []], ["accepted", []], ["stopped", []],
  ] as [QaState, string[]][])("V-10f allows %s only %j and none while a request is pending", (state, expected) => {
    expect(qaActions(qaCycleOf({ state }))).toEqual(expected);
    expect(qaActions(qaCycleOf({ state, pending: true }))).toEqual([]);
  });

  it("V-10e lets a new QA start only without a cycle or after a final one", () => {
    expect(qaCanStart(null)).toBe(true);
    expect(qaCanStart(qaCycleOf({ state: "stopped" }))).toBe(true);
    expect(qaCanStart(qaCycleOf({ state: "caveats" }))).toBe(false);
  });

  it("V-10b polls a non-final cycle or a pending request and nothing else", () => {
    expect(qaShouldPoll(qaOf(qaCycleOf({ state: "failed" })))).toBe(true);
    expect(qaShouldPoll(qaOf(qaCycleOf({ state: "approved", pending: true })))).toBe(true);
    expect(qaShouldPoll(qaOf(qaCycleOf({ state: "approved" })))).toBe(false);
    expect(qaShouldPoll(qaOf(null))).toBe(false);
  });

  it("V-10d defaults to the newest round that has a report", () => {
    const empty = { reportPath: null, reportVersionId: null, verdict: null, at: null };
    expect(defaultQaRound([qaRoundOf(1), qaRoundOf(2), qaRoundOf(3, empty)])).toBe(2);
    expect(defaultQaRound([qaRoundOf(1, empty)])).toBeNull();
  });

  it("V-10c changes the plan key when planning ends or a new report arrives", () => {
    expect(planKeyOf(qaCycleOf({ stepRole: "qa_plan" }))).toBeNull();
    const testing = planKeyOf(qaCycleOf({ stepRole: "qa", rounds: [] }));
    expect(testing).not.toBeNull();
    expect(planKeyOf(qaCycleOf({ stepRole: "qa", rounds: [qaRoundOf(1)] }))).not.toBe(testing);
    expect(planKeyOf(qaCycleOf({ stepRole: "qa", rounds: [] }))).toBe(testing);
  });
});
