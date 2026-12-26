import { describe, expect, it } from "vitest";
import { changedLockedStage, lockedStages } from "./automationConfigChange";
const CHOICE = { agent: "codex", model: "gpt-5-codex", effort: "high" } as const;
const automationConfig = { roundLimit: 3, acceptCaveats: false, review: { reviewer: CHOICE, fixes: { default: CHOICE, byType: [] } }, qa: null, regression: { runner: CHOICE, executor: CHOICE }, publication: { choice: CHOICE, baseBranch: "main" } };

describe("automation config changes", () => {
  it("locks started stages and leaves round rules editable", () => {
    const next = { ...automationConfig, roundLimit: 8, acceptCaveats: true, regression: { ...automationConfig.regression, runner: { ...automationConfig.regression.runner, model: "new-model" } } };
    expect(lockedStages("review")).toEqual(["execution", "review"]);
    expect(changedLockedStage(automationConfig, next, "review")).toBeNull();
    expect(changedLockedStage(automationConfig, { ...next, review: { reviewer: { ...CHOICE, model: "different" }, fixes: automationConfig.review.fixes } }, "review")).toBe("review");
  });
});
