import { describe, expect, it } from "vitest";
import { decideAutomation } from "./automationDecision";
import { situation } from "./__fixtures__/automationSituations";
import type { AutomationConfig, AutomationStage } from "./automationTypes";

const choice = { agent: "codex", model: "gpt-5-codex", effort: "high" } as const;
const config: AutomationConfig = { roundLimit: 3, acceptCaveats: false, review: { reviewer: choice, fixes: { default: choice, byType: [] } }, qa: { qa: choice, executor: choice }, regression: { runner: choice, executor: choice }, publication: { choice, baseBranch: "main" } };
const rules = { roundLimit: 3, acceptCaveats: false };
const cycle = (state: string, overrides: Record<string, unknown> = {}) => ({ ...situation().review!, state, ...overrides });
const run = (state: ReturnType<typeof situation>, stage: AutomationStage, retries = 0, regressionReruns = 0, acceptCaveats = false) => decideAutomation({ config, stage, rules: { ...rules, acceptCaveats }, retries, regressionReruns, situation: state });
const runNoQa = (state: ReturnType<typeof situation>, stage: AutomationStage, retries = 0, regressionReruns = 0) => decideAutomation({ config: { ...config, qa: null }, stage, rules, retries, regressionReruns, situation: state });

describe("automation stage decisions", () => {
  it("requests accept for approved review and pauses or accepts caveats by configuration", () => {
    expect(run(situation({ review: cycle("approved") }), "review")).toEqual({ kind: "request", stage: "review", action: "accept" });
    expect(run(situation({ review: cycle("caveats") }), "review")).toEqual({ kind: "pause", stage: "review", code: "caveats", reason: "A Revisão terminou com ressalvas" });
    expect(run(situation({ qa: cycle("caveats") }), "qa", 0, 0, true)).toEqual({ kind: "request", stage: "qa", action: "accept" });
    expect(run(situation({ qa: cycle("caveats") }), "qa")).toMatchObject({ code: "caveats", reason: "O QA terminou com ressalvas" });
  });

  it("requests a regression fix below the limit and pauses at the limit", () => {
    const regression = { ...cycle("caveats", { round: 1 }), code: "changed" as const };
    expect(runNoQa(situation({ regression }), "regression")).toEqual({ kind: "request", stage: "regression", action: "fix" });
    expect(runNoQa(situation({ regression: { ...regression, round: 3 } }), "regression")).toEqual({ kind: "pause", stage: "regression", code: "round_limit", reason: "A Regressão chegou ao limite de 3 rodadas sem aprovação" });
  });

  it.each([[1, 3], [1, 1], [3, 3]])("V-01g retries a crashed regression once at round %i of %i and then pauses", (round, roundLimit) => {
    const regression = { ...cycle("failed", { round, failure: "Falha do agente" }), code: "current" as const };
    const decide = (retries: number) => decideAutomation({ config: { ...config, qa: null }, stage: "regression", rules: { ...rules, roundLimit }, retries, regressionReruns: 0, situation: situation({ regression }) });
    expect(decide(0)).toEqual({ kind: "request", stage: "regression", action: "retry" });
    expect(decide(1)).toEqual({ kind: "pause", stage: "regression", code: "stage_failed", reason: "Falha do agente" });
  });

  it("pauses regression findings at a limit of one round and waits while it runs", () => {
    const regression = { ...cycle("caveats", { round: 1 }), code: "current" as const };
    const decide = (state: string) => decideAutomation({ config: { ...config, qa: null }, stage: "regression", rules: { ...rules, roundLimit: 1 }, retries: 0, regressionReruns: 0, situation: situation({ regression: { ...regression, state } }) });
    expect(decide("caveats")).toMatchObject({ code: "round_limit" });
    expect(decide("executing")).toEqual({ kind: "wait" });
  });

  it("retries one failed review or publication and pauses after the second failure", () => {
    const failedReview = cycle("failed", { failure: "Falha do agente" });
    expect(run(situation({ review: failedReview }), "review")).toEqual({ kind: "request", stage: "review", action: "retry" });
    expect(run(situation({ review: failedReview }), "review", 1)).toEqual({ kind: "pause", stage: "review", code: "stage_failed", reason: "Falha do agente" });
    const publication = { state: "blocked" as const, prUrl: null, failure: "Push recusado" };
    const regression = { ...cycle("approved"), code: "current" as const };
    expect(runNoQa(situation({ publication, regression }), "publication")).toEqual({ kind: "request", stage: "publication", action: "retry" });
    expect(runNoQa(situation({ publication, regression }), "publication", 1)).toMatchObject({ code: "stage_failed", reason: "Push recusado" });
  });

  it("pauses immediately for usage limits and a review round limit", () => {
    expect(run(situation({ review: cycle("failed", { usageLimited: "Conta libera às 14:00" }) }), "review")).toMatchObject({ code: "usage_limit", reason: "Conta libera às 14:00" });
    expect(run(situation({ qa: cycle("failed", { failureCode: "round_limit" }) }), "qa")).toEqual({ kind: "pause", stage: "qa", code: "round_limit", reason: "O QA chegou ao limite de 3 rodadas sem aprovação" });
  });

  it("repeats regression once when code changed and then pauses", () => {
    const regression = { ...cycle("approved"), code: "changed" as const };
    expect(runNoQa(situation({ regression }), "regression")).toEqual({ kind: "start", stage: "regression" });
    expect(runNoQa(situation({ regression: { ...regression, code: "unknown" } }), "regression", 0, 1)).toMatchObject({ code: "stage_failed" });
  });

  it("restarts QA completed before the review and distinguishes operator stops", () => {
    const earlyQa = cycle("approved", { startedAt: new Date("2026-01-01T01:30:00Z") });
    expect(run(situation({ qa: earlyQa }), "qa")).toEqual({ kind: "start", stage: "qa" });
    expect(run(situation({ review: cycle("stopped", { endedByOperator: true }) }), "review")).toMatchObject({ code: "stage_stopped", reason: "Você parou a Revisão" });
    expect(run(situation({ review: cycle("stopped", { stopReason: "O plano mudou." }) }), "review")).toMatchObject({ code: "work_changed", reason: "O plano mudou." });
  });
});

const opened = (state: string) => cycle(state, { startedAt: new Date("2026-01-01T02:30:00Z") });

describe("a stage opened by hand is adopted", () => {
  it.each(["reviewing", "executing", "caveats", "failed"])("takes over a %s QA instead of starting another", (state) => {
    expect(run(situation({ qa: opened(state) }), "review")).toEqual({ kind: "adopt", stage: "qa" });
  });

  it("takes over an open regression or publication and starts what only finished before", () => {
    const regression = { ...opened("executing"), code: "current" as const };
    expect(run(situation({ qa: opened("approved"), regression }), "qa")).toEqual({ kind: "adopt", stage: "regression" });
    const approved = { ...opened("approved"), code: "current" as const };
    const publication = (state: "publishing" | "blocked") => situation({ qa: opened("approved"), regression: approved, publication: { state, prUrl: null, failure: null } });
    expect(run(publication("publishing"), "regression")).toEqual({ kind: "adopt", stage: "publication" });
    expect(run(publication("blocked"), "regression")).toEqual({ kind: "start", stage: "publication" });
    const old = cycle("failed", { startedAt: new Date("2026-01-01T01:30:00Z") });
    expect(run(situation({ qa: old }), "review")).toEqual({ kind: "start", stage: "qa" });
  });
});
