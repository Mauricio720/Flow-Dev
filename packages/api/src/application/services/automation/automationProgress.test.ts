import { describe, expect, it } from "vitest";
import { decideAutomation } from "./automationDecision";
import { firstPendingStage } from "./automationProgress";
import { situation } from "./__fixtures__/automationSituations";
import type { AutomationConfig, AutomationStage } from "./automationTypes";

const choice = { agent: "codex", model: "gpt-5-codex", effort: "high" } as const;
const config: AutomationConfig = { roundLimit: 3, acceptCaveats: false, review: { reviewer: choice, fixes: { default: choice, byType: [] } }, qa: { qa: choice, executor: choice }, regression: { runner: choice, executor: choice }, publication: { choice, baseBranch: "main" } };
const rules = { roundLimit: 3, acceptCaveats: false };
const decision = (state: ReturnType<typeof situation>, stage: AutomationStage = "execution") => decideAutomation({ config, stage, rules, retries: 0, regressionReruns: 0, situation: state });

describe("automation progress", () => {
  it("moves through every plan stage and completes after the PR opens", () => {
    expect(decision(situation({ review: null })).kind).toBe("start");
    expect(decision(situation({ qa: null }), "review")).toEqual({ kind: "start", stage: "qa" });
    const qaDone = { state: "approved", round: 1, revision: 1, pending: null, partial: false, failure: null, failureCode: null, usageLimited: null, endedByOperator: false, stopReason: null, startedAt: new Date("2026-01-01T02:01:00Z"), endedAt: new Date("2026-01-01T03:00:00Z") };
    expect(decision(situation({ qa: qaDone }), "qa")).toEqual({ kind: "start", stage: "regression" });
    const regression = { ...qaDone, code: "current" as const };
    expect(decision(situation({ qa: qaDone, regression }), "regression")).toEqual({ kind: "start", stage: "publication" });
    expect(decision(situation({ qa: qaDone, regression, publication: { state: "opened", prUrl: "https://github.com/a/b/pull/1", failure: null } }), "publication")).toEqual({ kind: "complete" });
  });

  it("skips QA when disabled and skips review on direct execution", () => {
    const noQa = { ...config, qa: null };
    expect(firstPendingStage({ config: noQa, situation: situation({ qa: null }) })).toBe("regression");
    const direct = situation({ route: "direct", execution: { state: "accepted", tasksComplete: true, planRunning: false, verdict: "approved", sessionId: "session", sessionStatus: "completed", failure: null, pauseReason: null, usageLimited: null, pauseCode: null, endedByOperator: false, startedAt: new Date("2026-01-01T00:00:00Z"), endedAt: new Date("2026-01-01T01:00:00Z") }, review: null });
    expect(firstPendingStage({ config: { ...config, review: null, qa: null }, situation: direct })).toBe("regression");
  });

  it("waits for busy, unanswered and already running work", () => {
    expect(decision(situation({ busy: true }))).toEqual({ kind: "wait" });
    expect(decision(situation({ needsAnswer: true }))).toEqual({ kind: "wait" });
    expect(decision(situation({ review: { ...situation().review!, state: "reviewing" } }), "review")).toEqual({ kind: "wait" });
    expect(firstPendingStage({ config, situation: situation({ execution: { ...situation().execution, state: "running", planRunning: true } }) })).toBe("execution");
  });

  it("returns the earliest stage that remains unfulfilled", () => {
    expect(firstPendingStage({ config, situation: situation({ qa: { ...situation().review!, state: "approved", startedAt: new Date("2026-01-01T01:30:00Z") } }) })).toBe("qa");
    expect(firstPendingStage({ config, situation: situation({ review: { ...situation().review!, partial: true } }) })).toBe("review");
  });
});
