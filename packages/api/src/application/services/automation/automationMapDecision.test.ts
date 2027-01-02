import { describe, expect, it } from "vitest";
import { decideAutomation } from "./automationDecision";
import { decidePausedAutomation } from "./automationPausedDecision";
import type { AutomationSituation } from "./automationSituationTypes";
import type { AutomationPauseCode } from "./automationTypes";
import { situation } from "./__fixtures__/automationSituations";

const choice = { agent: "codex", model: "gpt-5-codex", effort: "high" } as const;
const config = { roundLimit: 3, acceptCaveats: false, review: { reviewer: choice, fixes: { default: choice, byType: [] } }, qa: null, regression: { runner: choice, executor: choice }, publication: { choice, baseBranch: "main" } };
const regression = { ...situation().review!, state: "approved", code: "current" as const };
const base = { config, stage: "publication" as const, rules: { roundLimit: 3, acceptCaveats: false }, retries: 0, regressionReruns: 0 };
const ready = (mapReconciliation?: AutomationSituation["mapReconciliation"], patch: Partial<AutomationSituation> = {}) => situation({ regression, mapReconciliation, ...patch });
const decide = (state: AutomationSituation, stage: "regression" | "publication" = "publication") => decideAutomation({ ...base, stage, situation: state });
const paused = (state: AutomationSituation, pauseCode: AutomationPauseCode = "map_pending") => decidePausedAutomation({ ...base, situation: state, pauseCode });

describe("automation decisions waiting for the map", () => {
  it.each(["regression", "publication"] as const)("V-11a waits without pausing or starting while preparing (stage %s)", (stage) => {
    expect(decide(ready({ state: "preparing", pendingTargets: 2 }), stage)).toEqual({ kind: "wait" });
  });

  it("V-11b pauses on the Publication with the number of targets", () => {
    expect(decide(ready({ state: "pending", pendingTargets: 2 }), "regression")).toEqual({ kind: "pause", stage: "publication", code: "map_pending", reason: "Falta reconciliar o mapa: 2 alvos sem decisão" });
  });

  it("V-11c pauses with the failure reason, also instead of retrying a blocked publication", () => {
    const map = { state: "failed", pendingTargets: 2, reason: "Limite de uso" } as const;
    const pause = { kind: "pause", stage: "publication", code: "map_pending", reason: "Falta reconciliar o mapa: Limite de uso" };
    expect(decide(ready(map))).toEqual(pause);
    expect(decide(ready(map, { publication: { state: "blocked", prUrl: null, failure: "Push recusado" } }))).toEqual(pause);
  });

  it.each(["settled", "not_required"] as const)("V-11d resumes once the map is %s", (state) => {
    expect(paused(ready({ state, pendingTargets: 0 }))).toEqual({ kind: "resume" });
  });

  it.each(["pending", "failed", "preparing"] as const)("V-11d stays paused while %s", (state) => {
    expect(paused(ready({ state, pendingTargets: 1 }))).toEqual({ kind: "wait" });
  });

  it("V-11e keeps an operator pause and starts publishing without links", () => {
    expect(paused(ready({ state: "settled", pendingTargets: 0 }), "operator")).toEqual({ kind: "wait" });
    expect(decide(ready({ state: "not_required", pendingTargets: 0 }))).toEqual({ kind: "start", stage: "publication" });
    expect(decide(ready(undefined))).toEqual({ kind: "start", stage: "publication" });
  });
});
