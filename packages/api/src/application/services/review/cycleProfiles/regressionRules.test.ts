import { describe, expect, it } from "vitest";
import { TaskError } from "../../tasks/taskErrors";
import { allowedRegressionActions, applyRegressionAction, applyRegressionStage } from "./regressionRules";

describe("regression cycle rules", () => {
  it("V-04a allows only the actions listed for each of the seven states", () => {
    expect(["reviewing", "executing", "caveats", "failed", "approved", "accepted", "stopped"].map((state) => allowedRegressionActions(state as never))).toEqual([["stop"], ["stop"], ["accept", "fix"], ["retry", "accept", "stop"], ["retry", "accept"], ["retry", "accept"], []]);
    expect(() => applyRegressionAction({ state: "reviewing", role: "regression", round: 1 }, "fix")).toThrow(new TaskError("review_action_invalid"));
  });
  it("V-04b maps completed, broken and blocked stages to their cycle outcomes", () => {
    const current = { state: "reviewing", role: "regression", round: 1 } as const;
    expect(applyRegressionStage(current, "aprovada")).toEqual({ state: "approved", role: "regression", round: 1, verdict: "approved", ends: true });
    expect(applyRegressionStage(current, "quebras")).toEqual({ state: "caveats", role: "regression", round: 1, verdict: "caveats", ends: false });
    expect(applyRegressionStage(current, "bloqueada")).toEqual({ state: "failed", role: "regression", round: 1, verdict: null, ends: false });
  });
  it("V-04c sends fix to execution and starts the next regression round", () => {
    expect(applyRegressionAction({ state: "caveats", role: "regression", round: 1 }, "fix")).toMatchObject({ state: "executing", role: "execute", round: 1 });
    expect(applyRegressionStage({ state: "executing", role: "execute", round: 1 }, "regressao")).toMatchObject({ state: "reviewing", role: "regression", round: 2 });
  });
  it("V-04d accepts from broken, failed, approved and accepted states", () => {
    for (const state of ["caveats", "failed", "approved", "accepted"] as const) expect(applyRegressionAction({ state, role: "regression", round: 2 }, "accept")).toMatchObject({ state: "accepted", round: 2, ends: true });
  });
  it("V-04e retries the failed role in the same round and stops active or failed cycles", () => {
    expect(applyRegressionAction({ state: "failed", role: "execute", round: 3 }, "retry")).toMatchObject({ state: "executing", role: "execute", round: 3 });
    expect(applyRegressionAction({ state: "failed", role: "regression", round: 3 }, "retry")).toMatchObject({ state: "reviewing", role: "regression", round: 3 });
    for (const state of ["reviewing", "executing", "failed"] as const) expect(applyRegressionAction({ state, role: "regression", round: 3 }, "stop")).toMatchObject({ state: "stopped", round: 3, ends: true });
  });
});
