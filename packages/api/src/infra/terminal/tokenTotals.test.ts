import { describe, expect, it } from "vitest";
import type { SessionLogFields } from "../../application/services/terminal/sessionLog";
import { claudeTokenTotals, codexTokenTotals } from "./tokenTotals";

const BIG_NUMBER = 3_000_000_000;

function codexTotal(overrides: Record<string, number>) {
  return { total: { totalTokens: 0, inputTokens: 0, cachedInputTokens: 0, cacheWriteInputTokens: 0, outputTokens: 0, reasoningOutputTokens: 0, ...overrides }, last: {}, modelContextWindow: null };
}

function recordingLog() {
  const entries: Array<{ event: string; fields: SessionLogFields | undefined }> = [];
  return { entries, log: { info: (event: string, fields?: SessionLogFields) => { entries.push({ event, fields }); }, error: () => undefined } };
}

describe("claudeTokenTotals", () => {
  it("V-07a sums every model of the result, including subagents", () => {
    const modelUsage = {
      "claude-opus": { inputTokens: 1000, cacheReadInputTokens: 200_000, cacheCreationInputTokens: 8000, outputTokens: 3000 },
      "claude-haiku": { inputTokens: 200, cacheReadInputTokens: 50_000, cacheCreationInputTokens: 0, outputTokens: 400 },
    };
    expect(claudeTokenTotals({ modelUsage })).toEqual({ input: 1200, cacheRead: 250_000, cacheWrite: 8000, output: 3400 });
  });

  it("V-07e keeps totals above 2^31 exact and positive", () => {
    const modelUsage = { a: { inputTokens: BIG_NUMBER, cacheReadInputTokens: BIG_NUMBER, cacheCreationInputTokens: 1, outputTokens: BIG_NUMBER } };
    expect(claudeTokenTotals({ modelUsage })).toEqual({ input: BIG_NUMBER, cacheRead: BIG_NUMBER, cacheWrite: 1, output: BIG_NUMBER });
  });

  it("returns nothing when the result has no model usage", () => {
    expect(claudeTokenTotals({})).toBeNull();
    expect(claudeTokenTotals({ modelUsage: "x" })).toBeNull();
  });
});

describe("codexTokenTotals", () => {
  it("V-07b removes the cache from the reported input", () => {
    const usage = codexTotal({ inputTokens: 10_000, cachedInputTokens: 7000, cacheWriteInputTokens: 1000, outputTokens: 900 });
    expect(codexTokenTotals(usage)).toEqual({ input: 2000, cacheRead: 7000, cacheWrite: 1000, output: 900 });
  });

  it("V-07c does not add reasoning tokens on top of the output", () => {
    const usage = codexTotal({ outputTokens: 900, reasoningOutputTokens: 300 });
    expect(codexTokenTotals(usage)?.output).toBe(900);
  });

  it("V-07d turns a negative input into 0 and logs it", () => {
    const { entries, log } = recordingLog();
    const usage = codexTotal({ inputTokens: 100, cachedInputTokens: 500 });
    expect(codexTokenTotals(usage, log)).toEqual({ input: 0, cacheRead: 500, cacheWrite: 0, output: 0 });
    expect(entries).toEqual([{ event: "token-usage-input-clamped", fields: { reportedInput: 100, cacheRead: 500, cacheWrite: 0 } }]);
  });

  it("V-07e keeps totals above 2^31 exact", () => {
    const usage = codexTotal({ inputTokens: BIG_NUMBER + 10, cachedInputTokens: 10, outputTokens: BIG_NUMBER });
    expect(codexTokenTotals(usage)).toEqual({ input: BIG_NUMBER, cacheRead: 10, cacheWrite: 0, output: BIG_NUMBER });
  });

  it("returns nothing when the notification has no total", () => {
    expect(codexTokenTotals({})).toBeNull();
    expect(codexTokenTotals(null)).toBeNull();
  });
});
