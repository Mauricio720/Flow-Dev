import { describe, expect, it } from "vitest";
import { situation } from "./__fixtures__/automationSituations";
import { decideAutomation } from "./automationDecision";
import type { AutomationSituation, CycleSituation, PublicationSituation } from "./automationSituationTypes";
import type { AutomationStage } from "./automationTypes";

const choice = { agent: "codex", model: "gpt-5-codex", effort: "high" } as const;
const config = { roundLimit: 3, acceptCaveats: false, review: { reviewer: choice, fixes: { default: choice, byType: [] } }, qa: { qa: choice, executor: choice }, regression: { runner: choice, executor: choice }, publication: { choice, baseBranch: "main" } };
const STOPPED_AT = new Date("2026-01-01T03:00:00Z");
const after = new Date("2026-01-01T04:00:00Z");
const failed = (overrides: Partial<CycleSituation> = {}): CycleSituation => ({ ...situation().review!, state: "failed", startedAt: new Date("2026-01-01T02:30:00Z"), updatedAt: STOPPED_AT, endedByOperator: true, ...overrides });
const blocked = (overrides: Partial<PublicationSituation> = {}): PublicationSituation => ({ state: "blocked", prUrl: null, failure: "A sessão foi encerrada sem relatório.", finishedAt: STOPPED_AT, endedByOperator: true, ...overrides });
const passed = { qa: failed({ state: "approved", endedByOperator: false }), regression: { ...failed({ state: "approved", endedByOperator: false }), code: "current" as const } };
const decide = (state: AutomationSituation, stage: AutomationStage, extra: { retries?: number; resumedAt?: Date } = {}) => decideAutomation({ config, stage, rules: { roundLimit: 3, acceptCaveats: false }, retries: 0, regressionReruns: 0, ...extra, situation: state });

const STAGES = [
  { stage: "review", label: "Você parou a Revisão", state: (overrides: Partial<CycleSituation>) => situation({ review: failed(overrides) }) },
  { stage: "qa", label: "Você parou o QA", state: (overrides: Partial<CycleSituation>) => situation({ qa: failed(overrides) }) },
  { stage: "regression", label: "Você parou a Regressão", state: (overrides: Partial<CycleSituation>) => situation({ qa: passed.qa, regression: { ...failed(overrides), code: "current" } }) },
] as const;

describe("a failed stage whose session the operator stopped", () => {
  it.each(STAGES)("pauses $stage as stopped, without a retry, even with retries left or spent", ({ stage, label, state }) => {
    for (const retries of [0, 1]) expect(decide(state({}), stage, { retries })).toEqual({ kind: "pause", stage, code: "stage_stopped", reason: label });
  });

  it.each(STAGES)("starts $stage again after resume", ({ stage, state }) => {
    expect(decide(state({}), stage, { resumedAt: after })).toEqual({ kind: "request", stage, action: "retry" });
  });

  it.each(STAGES)("keeps the usage limit, the round limit and the plain crash of $stage", ({ stage, state }) => {
    expect(decide(state({ usageLimited: "Limite de uso atingido" }), stage)).toMatchObject({ code: "usage_limit" });
    expect(decide(state({ failureCode: "round_limit" }), stage)).toMatchObject({ code: "round_limit" });
    expect(decide(state({ endedByOperator: false }), stage)).toEqual({ kind: "request", stage, action: "retry" });
  });

  it("pauses a stopped publication, starts it again after resume and keeps the other causes", () => {
    const state = (overrides: Partial<PublicationSituation> = {}) => situation({ ...passed, publication: blocked(overrides) });
    expect(decide(state(), "publication")).toEqual({ kind: "pause", stage: "publication", code: "stage_stopped", reason: "Você parou a Publicação" });
    expect(decide(state(), "publication", { resumedAt: after })).toEqual({ kind: "request", stage: "publication", action: "retry" });
    expect(decide(state({ usageLimited: "Limite de uso atingido" }), "publication")).toMatchObject({ code: "usage_limit" });
    expect(decide(state({ endedByOperator: false }), "publication")).toEqual({ kind: "request", stage: "publication", action: "retry" });
    expect(decide(state({ state: "opened" }), "publication")).toEqual({ kind: "complete" });
  });
});
