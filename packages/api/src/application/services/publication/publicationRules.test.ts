import { describe, expect, it } from "vitest";
import { isSessionBusy, publicationBlockReason, type EligibilityInput } from "./publicationRules";

const ready: EligibilityInput = { hasIssue: true, workClosed: false, publishing: false, sessionBusy: false, latestCycle: { state: "accepted", partial: false }, executionReview: null, regression: { state: "approved", code: "current" } };

describe("publication eligibility", () => {
  it.each(["accepted"] as const)("allows a review the operator accepted (state %s) on every route", (state) => {
    expect(publicationBlockReason({ ...ready, latestCycle: { state, partial: false } })).toBeNull();
  });

  it.each(["approved", "stopped", "failed", "reviewing", "executing", "caveats"] as const)("requires the latest cycle to be accepted when it is %s", (state) => {
    expect(publicationBlockReason({ ...ready, latestCycle: { state, partial: false } })).toBe("review_not_approved");
  });

  it("requires a review cycle even when a direct session has finished", () => {
    expect(publicationBlockReason({ ...ready, latestCycle: null })).toBe("review_not_approved");
  });

  it.each(["opening", "running", "unconfirmed"] as const)("treats %s sessions as busy", (status) => {
    expect(isSessionBusy(status)).toBe(true);
  });

  it.each(["asking", "waiting", "interrupted", "ended", "launch_failed"] as const)("treats %s sessions as not busy", (status) => {
    expect(isSessionBusy(status)).toBe(false);
  });

  it("uses work closure, publication, review, and session priority after issue presence", () => {
    expect(publicationBlockReason({ ...ready, workClosed: true, publishing: true, sessionBusy: true, latestCycle: { state: "stopped", partial: false } })).toBe("work_closed");
    expect(publicationBlockReason({ ...ready, publishing: true, sessionBusy: true, latestCycle: { state: "stopped", partial: false } })).toBe("publishing");
    expect(publicationBlockReason({ ...ready, sessionBusy: true, latestCycle: { state: "stopped", partial: false } })).toBe("review_not_approved");
    expect(publicationBlockReason({ ...ready, sessionBusy: true })).toBe("session_busy");
    expect(publicationBlockReason({ ...ready, latestCycle: { state: "stopped", partial: false } })).toBe("review_not_approved");
  });

  it("prioritizes no issue over every other block reason", () => {
    expect(publicationBlockReason({ ...ready, hasIssue: false, workClosed: true, publishing: true, sessionBusy: true, latestCycle: { state: "stopped", partial: false } })).toBe("no_issue");
  });

  it("requires the newest cycle instead of reusing an older approval", () => {
    const newestCycle = { state: "reviewing", partial: false } as const;
    expect(publicationBlockReason({ ...ready, latestCycle: newestCycle })).toBe("review_not_approved");
  });

  it.each(["implementing", "reviewing", "fixing", "blocked"] as const)("blocks the new flow while the execution review is %s", (state) => {
    expect(publicationBlockReason({ ...ready, latestCycle: null, executionReview: { state } })).toBe("execution_review_pending");
  });

  it.each(["approved", "accepted"] as const)("releases the new flow without a review cycle when the execution review is %s", (state) => {
    expect(publicationBlockReason({ ...ready, latestCycle: null, executionReview: { state } })).toBeNull();
  });

  it("lets the execution review decide over an older accepted review cycle", () => {
    expect(publicationBlockReason({ ...ready, executionReview: { state: "fixing" } })).toBe("execution_review_pending");
  });

  it("keeps busy sessions blocking an approved execution review", () => {
    expect(publicationBlockReason({ ...ready, sessionBusy: true, latestCycle: null, executionReview: { state: "approved" } })).toBe("session_busy");
  });

  it("V-09a blocks without any Regression", () => {
    expect(publicationBlockReason({ ...ready, regression: null })).toBe("regression_pending");
  });

  it.each(["reviewing", "caveats", "executing", "failed", "stopped"] as const)("V-09a blocks while the Regression is %s", (state) => {
    expect(publicationBlockReason({ ...ready, regression: { state, code: "current" } })).toBe("regression_pending");
  });

  it.each(["approved", "accepted"] as const)("releases an %s Regression for the current code and holds it for changed or unreadable code", (state) => {
    expect(publicationBlockReason({ ...ready, regression: { state, code: "current" } })).toBeNull();
    expect(publicationBlockReason({ ...ready, regression: { state, code: "changed" } })).toBe("regression_stale");
    expect(publicationBlockReason({ ...ready, regression: { state, code: "unknown" } })).toBe("regression_unknown");
  });

  it("V-09b orders the review reason, then the Regression, then busy sessions", () => {
    expect(publicationBlockReason({ ...ready, latestCycle: null, regression: null })).toBe("review_not_approved");
    expect(publicationBlockReason({ ...ready, latestCycle: null, executionReview: { state: "fixing" }, regression: null })).toBe("execution_review_pending");
    expect(publicationBlockReason({ ...ready, regression: null, sessionBusy: true })).toBe("regression_pending");
    expect(publicationBlockReason({ ...ready, sessionBusy: true })).toBe("session_busy");
  });

  it.each([["preparing", "map_preparing"], ["pending", "map_pending"], ["failed", "map_failed"], ["settled", null], ["not_required", null]] as const)("V-10a maps the reconciliation state %s to %s", (mapReconciliation, reason) => {
    expect(publicationBlockReason({ ...ready, mapReconciliation })).toBe(reason);
  });

  it.each([[null, "regression_pending"], [{ state: "approved", code: "changed" }, "regression_stale"], [{ state: "approved", code: "unknown" }, "regression_unknown"]] as const)("V-10b puts the Regression reason before the map", (regression, reason) => {
    expect(publicationBlockReason({ ...ready, regression, mapReconciliation: "pending" })).toBe(reason);
  });

  it("V-10b reports the map instead of the busy proposal session", () => {
    expect(publicationBlockReason({ ...ready, sessionBusy: true, mapReconciliation: "preparing" })).toBe("map_preparing");
  });
});
