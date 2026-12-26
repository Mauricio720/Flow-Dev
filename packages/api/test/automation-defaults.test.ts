import { describe, expect, it } from "vitest";
import { automationDefaults } from "../src/application/services/automation/automationDefaults";

const CHOICE = { agent: "codex", model: "gpt-5-codex", effort: "high" } as const;

describe("automation defaults", () => {
  it("uses stage suggestions, keeps QA off and applies configured defaults", async () => {
    const result = await automationDefaults({ route: "tech_spec", review: Promise.resolve({ reviewer: CHOICE, fixes: { default: CHOICE } as never }), regression: Promise.resolve({ runner: CHOICE, executor: CHOICE }), publication: Promise.resolve({ choice: CHOICE, baseBranch: "development" }) });
    expect(result).toEqual({ roundLimit: 3, acceptCaveats: false, review: { reviewer: CHOICE, fixes: { default: CHOICE } }, qa: null, regression: { runner: CHOICE, executor: CHOICE }, publication: { choice: CHOICE, baseBranch: "development" } });
  });
  it("uses prior config and omits review in direct execution", async () => {
    const previous = { roundLimit: 5, acceptCaveats: true, review: null, qa: null, regression: { runner: CHOICE, executor: CHOICE }, publication: { choice: CHOICE, baseBranch: "main" } };
    const result = await automationDefaults({ route: "direct_execution", review: Promise.resolve({ reviewer: CHOICE, fixes: {} as never }), regression: Promise.resolve({ runner: CHOICE, executor: CHOICE }), publication: Promise.resolve({ choice: CHOICE, baseBranch: "" }), previous });
    expect(result).toEqual(previous);
  });
});
