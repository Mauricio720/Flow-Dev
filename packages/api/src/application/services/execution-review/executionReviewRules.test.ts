import { describe, expect, it } from "vitest";
import type { ExecutionReviewState } from "../../database/dao/executionReviewDao";
import { canTransition, isFinalState, nextStepForVerdict, verdictFromCounts } from "./executionReviewRules";

describe("execution review transitions", () => {
  it("V-01a allows every transition of the state table", () => {
    const allowed: [ExecutionReviewState | null, ExecutionReviewState][] = [[null, "implementing"], ["implementing", "reviewing"], ["fixing", "reviewing"], ["reviewing", "approved"], ["reviewing", "fixing"], ["reviewing", "blocked"], ["blocked", "fixing"], ["blocked", "accepted"]];
    for (const [from, to] of allowed) expect(canTransition(from, to), `${from} -> ${to}`).toBe(true);
  });

  it("V-01b refuses transitions outside the table", () => {
    const refused: [ExecutionReviewState | null, ExecutionReviewState][] = [["approved", "fixing"], ["approved", "reviewing"], ["accepted", "fixing"], ["accepted", "blocked"], ["implementing", "approved"], ["blocked", "reviewing"], ["reviewing", "accepted"], [null, "reviewing"], ["fixing", "blocked"]];
    for (const [from, to] of refused) expect(canTransition(from, to), `${from} -> ${to}`).toBe(false);
    expect(isFinalState("approved") && isFinalState("accepted")).toBe(true);
    expect(isFinalState("blocked")).toBe(false);
  });
});

describe("execution review verdict", () => {
  it("V-01c derives the verdict from the counts with blocked above pending above approved", () => {
    expect(verdictFromCounts({ fulfilled: 4, pending: 0, blocked: 0 })).toBe("approved");
    expect(verdictFromCounts({ fulfilled: 2, pending: 2, blocked: 0 })).toBe("pending");
    expect(verdictFromCounts({ fulfilled: 2, pending: 1, blocked: 1 })).toBe("blocked");
  });

  it("V-01c maps each verdict to the next state and action without a round limit", () => {
    expect(nextStepForVerdict("approved")).toEqual({ state: "approved", action: "close" });
    expect(nextStepForVerdict("pending")).toEqual({ state: "fixing", action: "fix" });
    expect(nextStepForVerdict("blocked")).toEqual({ state: "blocked", action: "block" });
    const round50 = verdictFromCounts({ fulfilled: 3, pending: 1, blocked: 0 });
    expect(nextStepForVerdict(round50).action).toBe("fix");
  });

  it("blocks pending corrections only when the current round reaches the configured limit", () => {
    expect(nextStepForVerdict("pending", true)).toEqual({ state: "blocked", action: "block" });
    expect(nextStepForVerdict("pending", false)).toEqual({ state: "fixing", action: "fix" });
  });
});
