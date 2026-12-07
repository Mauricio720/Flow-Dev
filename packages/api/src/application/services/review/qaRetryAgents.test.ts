import { describe, expect, it } from "vitest";
import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import { qaRetryAgentChange } from "./qaRetryAgents";

const CODEX = { agent: "codex", model: "gpt-6.1-terra", effort: "high" } as const;
const OPUS = { agent: "claude", model: "opus", effort: "medium" } as const;
const cycle = { reviewer: OPUS, executor: CODEX } as ReviewCycleRecord;

describe("qaRetryAgentChange", () => {
  it("swaps the executor and clears only its session", () => {
    expect(qaRetryAgentChange(cycle, { action: "retry", qa: OPUS, executor: OPUS })).toEqual({ reviewer: OPUS, executor: OPUS, clearReviewSession: false, clearExecuteSession: true });
  });

  it("keeps the cycle untouched when the choices did not change", () => {
    expect(qaRetryAgentChange(cycle, { action: "retry", qa: OPUS, executor: CODEX })).toBeUndefined();
    expect(qaRetryAgentChange(cycle, { action: "retry" })).toBeUndefined();
  });

  it("ignores choices on actions other than retry", () => {
    expect(qaRetryAgentChange(cycle, { action: "stop", executor: OPUS })).toBeUndefined();
  });
});
