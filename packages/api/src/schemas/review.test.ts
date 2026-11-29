import { describe, expect, it } from "vitest";
import { fixChoicesSchema, reviewStartInputSchema } from "./review";

const choice = { agent: "claude", model: "opus", effort: "max" };
const fixes = { default: choice, byType: [{ type: "backend", choice }] };
const input = { projectId: "00000000-0000-4000-8000-000000000001", taskId: "00000000-0000-4000-8000-000000000002", requestKey: "00000000-0000-4000-8000-000000000003", reviewer: choice, fixes, partial: false, allowOpenSessions: false, withoutCriteria: false };

describe("review start schema", () => {
  it("V-04c rejects duplicate fix types", () => {
    expect(fixChoicesSchema.safeParse({ ...fixes, byType: [fixes.byType[0], fixes.byType[0]] }).success).toBe(false);
  });
  it("V-04d rejects types outside the catalog", () => {
    expect(fixChoicesSchema.safeParse({ ...fixes, byType: [{ type: "database", choice }] }).success).toBe(false);
  });
  it("V-04e rejects the legacy executor field", () => {
    expect(reviewStartInputSchema.safeParse({ ...input, executor: choice, fixes: undefined }).success).toBe(false);
  });
  it("accepts one default and distinct catalog types", () => {
    expect(reviewStartInputSchema.safeParse(input).success).toBe(true);
  });
});
