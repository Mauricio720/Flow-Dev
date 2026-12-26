import { describe, expect, it } from "vitest";
import { decidePausedAutomation } from "./automationPausedDecision";
import { situation } from "./__fixtures__/automationSituations";

const choice = { agent: "codex", model: "gpt-5-codex", effort: "high" } as const;
const config = { roundLimit: 3, acceptCaveats: false, review: { reviewer: choice, fixes: { default: choice, byType: [] } }, qa: null, regression: { runner: choice, executor: choice }, publication: { choice, baseBranch: "main" } };
const run = (state: ReturnType<typeof situation>, pauseCode: "operator" | "work_changed" | "caveats" | "round_limit" | "stage_failed" | "usage_limit" | "criteria_blocked" | "plan_waiting", stage: "execution" | "review" = "review") => decidePausedAutomation({ config, stage, rules: { roundLimit: 3, acceptCaveats: false }, retries: 0, regressionReruns: 0, situation: state, pauseCode });

describe("paused automation decisions", () => {
  it.each(["caveats", "round_limit", "stage_failed", "usage_limit", "criteria_blocked", "plan_waiting"] as const)("resumes %s when its stage is active", (pauseCode) => {
    expect(run(situation({ review: { ...situation().review!, state: "reviewing" } }), pauseCode)).toEqual({ kind: "resume" });
  });

  it("waits for operator and work-changed pauses even after completion", () => {
    const completed = situation({ publication: { state: "opened", prUrl: "https://github.com/a/b/pull/1", failure: null } });
    expect(run(completed, "operator")).toEqual({ kind: "complete" });
    expect(run(situation(), "operator")).toEqual({ kind: "wait" });
    expect(run(situation(), "work_changed")).toEqual({ kind: "wait" });
  });

  it("resumes when the paused stage is fulfilled and otherwise waits", () => {
    expect(run(situation(), "caveats")).toEqual({ kind: "resume" });
    expect(run(situation({ review: { ...situation().review!, state: "failed" } }), "round_limit")).toEqual({ kind: "wait" });
  });
});
