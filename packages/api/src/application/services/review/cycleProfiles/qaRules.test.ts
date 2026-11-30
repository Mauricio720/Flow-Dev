import { describe, expect, it } from "vitest";
import { allowedQaActions, applyQaAction, applyQaStage } from "./qaRules";

describe("QA cycle rules", () => {
  it("V-02b plans without advancing the round and maps QA verdicts to transitions", () => {
    expect(applyQaStage({ state: "reviewing", role: "qa_plan", round: 1 }, "plano")).toEqual({ state: "reviewing", role: "qa", round: 1, verdict: null, ends: false });
    expect(applyQaStage({ state: "reviewing", role: "qa", round: 1 }, "execute")).toEqual({ state: "executing", role: "execute", round: 1, verdict: "rejected", ends: false });
    expect(applyQaStage({ state: "reviewing", role: "qa", round: 1 }, "aprovada")).toEqual({ state: "approved", role: "qa", round: 1, verdict: "approved", ends: true });
    expect(applyQaStage({ state: "reviewing", role: "qa", round: 1 }, "ressalvas")).toEqual({ state: "caveats", role: "qa", round: 1, verdict: "caveats", ends: false });
    expect(applyQaStage({ state: "reviewing", role: "qa_plan", round: 1 }, "bloqueada")).toMatchObject({ state: "failed", role: "qa_plan", round: 1 });
  });

  it("V-02c permits only actions for nonfinal QA states", () => {
    expect(allowedQaActions("reviewing")).toEqual(["stop"]);
    expect(allowedQaActions("executing")).toEqual(["stop"]);
    expect(allowedQaActions("caveats")).toEqual(["accept", "fix"]);
    expect(allowedQaActions("failed")).toEqual(["retry", "stop"]);
    for (const state of ["approved", "accepted", "stopped"] as const) expect(allowedQaActions(state)).toEqual([]);
    expect(() => applyQaAction({ state: "approved", role: "qa", round: 1 }, "stop")).toThrowError(expect.objectContaining({ reason: "review_action_invalid" }));
  });

  it("V-02d retries the same step, fixes caveats in place, and increments retest rounds", () => {
    expect(applyQaAction({ state: "failed", role: "qa_plan", round: 1 }, "retry")).toMatchObject({ state: "reviewing", role: "qa_plan", round: 1 });
    expect(applyQaAction({ state: "failed", role: "execute", round: 3 }, "retry")).toMatchObject({ state: "executing", role: "execute", round: 3 });
    expect(applyQaAction({ state: "caveats", role: "qa", round: 3 }, "fix")).toMatchObject({ state: "executing", role: "execute", round: 3 });
    expect(applyQaStage({ state: "executing", role: "execute", round: 9 }, "qa")).toMatchObject({ state: "reviewing", role: "qa", round: 10 });
  });

  it("V-02e accepts a valid stage after failure and keeps caveats nonfinal", () => {
    expect(applyQaStage({ state: "failed", role: "qa", round: 2 }, "aprovada")).toMatchObject({ state: "approved", ends: true });
    expect(applyQaStage({ state: "reviewing", role: "qa", round: 2 }, "ressalvas")).toMatchObject({ state: "caveats", ends: false });
    expect(() => applyQaAction({ state: "failed", role: "qa", round: 2 }, "fix")).toThrowError(expect.objectContaining({ reason: "review_action_invalid" }));
  });
});
