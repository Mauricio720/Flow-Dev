import { describe, expect, it } from "vitest";
import { situation } from "./__fixtures__/automationSituations";
import { decideAutomation } from "./automationDecision";
import type { AutomationSituation, CycleSituation } from "./automationSituationTypes";
import type { AutomationStage } from "./automationTypes";

const choice = { agent: "codex", model: "gpt-5-codex", effort: "high" } as const;
const config = { roundLimit: 3, acceptCaveats: false, review: { reviewer: choice, fixes: { default: choice, byType: [] } }, qa: { qa: choice, executor: choice }, regression: { runner: choice, executor: choice }, publication: { choice, baseBranch: "main" } };
const STOPPED_AT = new Date("2026-01-01T03:00:00Z");
const cycle = (state: string, overrides: Partial<CycleSituation> = {}): CycleSituation => ({ ...situation().review!, state, startedAt: new Date("2026-01-01T02:30:00Z"), updatedAt: STOPPED_AT, ...overrides });
const passedQa = cycle("approved");
const decide = (state: AutomationSituation, stage: AutomationStage, extra: { retries?: number; resumedAt?: Date } = {}) => decideAutomation({ config, stage, rules: { roundLimit: 3, acceptCaveats: false }, retries: 0, regressionReruns: 0, ...extra, situation: state });
const after = new Date("2026-01-01T04:00:00Z");
const before = new Date("2026-01-01T02:00:00Z");

describe("resume after a stopped stage", () => {
  it("gives one more round after the round limit and pauses on the next stop", () => {
    const limited = situation({ review: cycle("failed", { failureCode: "round_limit" }) });
    expect(decide(limited, "review", { resumedAt: after })).toEqual({ kind: "request", stage: "review", action: "retry" });
    expect(decide(limited, "review", { resumedAt: before })).toMatchObject({ code: "round_limit" });
    expect(decide(limited, "review", { resumedAt: after, retries: 1 })).toMatchObject({ code: "round_limit" });
  });

  it.each([["endedByOperator", { endedByOperator: true }, "stage_stopped"], ["work change", { stopReason: "O plano mudou." }, "work_changed"]] as const)("starts again a stage stopped by %s only after resume", (_name, stop, code) => {
    for (const stage of ["review", "regression"] as const) {
      const stopped = { ...cycle("stopped", { ...stop, endedAt: STOPPED_AT }), code: "current" as const };
      const state = situation(stage === "review" ? { review: stopped } : { qa: passedQa, regression: stopped });
      expect(decide(state, stage, { resumedAt: after })).toEqual({ kind: "start", stage });
      expect(decide(state, stage, { resumedAt: before })).toMatchObject({ kind: "pause", code });
    }
  });
});

describe("an accepted partial review", () => {
  it("starts a full review, also when the automation was on another stage", () => {
    const partial = situation({ review: cycle("accepted", { partial: true }) });
    expect(decide(partial, "review")).toEqual({ kind: "start", stage: "review" });
    expect(decide(partial, "execution")).toEqual({ kind: "start", stage: "review" });
  });
});
