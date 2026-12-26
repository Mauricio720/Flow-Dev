import { describe, expect, it } from "vitest";
import { automationConfigSchema } from "./automation";

const choice = { agent: "codex", model: "gpt-5-codex", effort: "high" } as const;
const config = { roundLimit: 3, acceptCaveats: false, review: { reviewer: choice, fixes: { default: choice, byType: [] } }, qa: { qa: choice, executor: choice }, regression: { runner: choice, executor: choice }, publication: { choice, baseBranch: "main" } };

describe("automationConfigSchema", () => {
  it("accepts configured limits from 1 to 10 and nullable stage choices", () => {
    expect(automationConfigSchema.safeParse({ ...config, roundLimit: 1, qa: null, review: null }).success).toBe(true);
    expect(automationConfigSchema.safeParse({ ...config, roundLimit: 10 }).success).toBe(true);
  });

  it("rejects limits outside 1 to 10", () => {
    expect(automationConfigSchema.safeParse({ ...config, roundLimit: 0 }).success).toBe(false);
    expect(automationConfigSchema.safeParse({ ...config, roundLimit: 11 }).success).toBe(false);
  });

  it("rejects duplicate fix types", () => {
    const duplicate = { ...config, review: { ...config.review, fixes: { default: choice, byType: [{ type: "bug", choice }, { type: "bug", choice }] } } };
    expect(automationConfigSchema.safeParse(duplicate).success).toBe(false);
  });
});
