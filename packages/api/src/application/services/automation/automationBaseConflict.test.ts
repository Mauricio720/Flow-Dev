import { describe, expect, it } from "vitest";
import { decideAutomation } from "./automationDecision";
import { situation } from "./__fixtures__/automationSituations";
import type { AutomationConfig } from "./automationTypes";

const choice = { agent: "codex", model: "gpt-5-codex", effort: "high" } as const;
const config: AutomationConfig = { roundLimit: 3, acceptCaveats: false, review: { reviewer: choice, fixes: { default: choice, byType: [] } }, qa: null, regression: { runner: choice, executor: choice }, publication: { choice, baseBranch: "main" } };
const rules = { roundLimit: 3, acceptCaveats: false };
const MARKS_LEFT = "O arquivo src/a.ts ainda contém marcas de conflito.";
const approved = { ...situation().review!, state: "approved", endedAt: new Date("2026-12-29T10:00:00Z"), code: "current" as const };

describe("automation base conflict", () => {
  it("V-08a repeats the regression after a newer publication conflict", () => {
    const decision = decideAutomation({ config, stage: "publication", rules, retries: 0, regressionReruns: 0, situation: situation({ regression: approved, baseConflict: { files: ["src/a.ts"], at: new Date("2026-12-29T11:00:00Z") } }) });
    expect(decision).toEqual({ kind: "start", stage: "regression" });
  });

  it("V-08b pauses after a second conflict and names the files", () => {
    const decision = decideAutomation({ config, stage: "regression", rules, retries: 0, regressionReruns: 1, situation: situation({ regression: approved, baseConflict: { files: ["src/a.ts", "src/b.ts"], at: new Date("2026-12-29T11:00:00Z") } }) });
    expect(decision).toMatchObject({ kind: "pause", stage: "regression", reason: "A base conflitou novamente nos arquivos: src/a.ts, src/b.ts." });
  });

  it("V-08g ignores a conflict older than the last regression", () => {
    const decision = decideAutomation({ config, stage: "publication", rules, retries: 0, regressionReruns: 0, situation: situation({ regression: approved, baseConflict: { files: ["src/a.ts"], at: new Date("2026-12-29T09:00:00Z") } }) });
    expect(decision).toEqual({ kind: "start", stage: "publication" });
  });

  it("V-08c waits while the regression is resolving the conflict, even after the only rerun", () => {
    const integrating = { ...approved, state: "executing", endedAt: null };
    const decision = decideAutomation({ config, stage: "regression", rules, retries: 0, regressionReruns: 1, situation: situation({ regression: integrating, baseConflict: { files: ["src/a.ts"], at: new Date("2026-12-29T11:00:00Z") } }) });
    expect(decision).toEqual({ kind: "wait" });
  });

  it.each([
    ["tries once more", 0, { kind: "request", stage: "regression", action: "retry" }],
    ["pauses with the reason, without accepting", 1, { kind: "pause", stage: "regression", code: "stage_failed", reason: expect.stringContaining(MARKS_LEFT) }],
  ])("V-08e %s when the integration fails", (_name, retries, expected) => {
    const failed = { ...approved, state: "failed", failure: MARKS_LEFT };
    const decision = decideAutomation({ config: { ...config, acceptCaveats: true }, stage: "regression", rules: { ...rules, acceptCaveats: true }, retries, regressionReruns: 0, situation: situation({ regression: failed }) });
    expect(decision).toMatchObject(expected);
  });
});
