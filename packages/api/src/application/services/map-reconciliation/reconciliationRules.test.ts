import { describe, expect, it } from "vitest";
import { reconciliationRequired, reconciliationSituation } from "./reconciliationRules";

describe("reconciliationRequired", () => {
  it("requires linked work without an open publication", () => {
    expect(reconciliationRequired({ hasLinks: true, lastOpenedAt: null, regressionEndedAt: null })).toBe(true);
    expect(reconciliationRequired({ hasLinks: false, lastOpenedAt: null, regressionEndedAt: null })).toBe(false);
  });
  it("requires a regression after the last publication", () => {
    const lastOpenedAt = new Date("2026-01-02T00:00:00Z");
    expect(reconciliationRequired({ hasLinks: true, lastOpenedAt, regressionEndedAt: new Date("2026-01-03T00:00:00Z") })).toBe(true);
    expect(reconciliationRequired({ hasLinks: true, lastOpenedAt, regressionEndedAt: lastOpenedAt })).toBe(false);
    expect(reconciliationRequired({ hasLinks: true, lastOpenedAt, regressionEndedAt: null })).toBe(false);
  });
});

describe("reconciliationSituation", () => {
  it("reports state and remaining target count", () => {
    expect(reconciliationSituation({ required: false, concluded: false, activeRun: false, failedRun: false, targetCount: 3, decidedCount: 0 })).toEqual({ state: "not_required", pendingTargets: 0 });
    expect(reconciliationSituation({ required: true, concluded: false, activeRun: true, failedRun: false, targetCount: 3, decidedCount: 1 })).toEqual({ state: "preparing", pendingTargets: 2 });
    expect(reconciliationSituation({ required: true, concluded: false, activeRun: false, failedRun: false, targetCount: 3, decidedCount: 1 })).toEqual({ state: "pending", pendingTargets: 2 });
    expect(reconciliationSituation({ required: true, concluded: false, activeRun: false, failedRun: true, targetCount: 2, decidedCount: 0 })).toEqual({ state: "failed", pendingTargets: 2 });
    expect(reconciliationSituation({ required: true, concluded: false, activeRun: false, failedRun: false, targetCount: 3, decidedCount: 3 })).toEqual({ state: "pending", pendingTargets: 0 });
    expect(reconciliationSituation({ required: true, concluded: true, activeRun: false, failedRun: false, targetCount: 3, decidedCount: 3 })).toEqual({ state: "settled", pendingTargets: 0 });
  });
});
