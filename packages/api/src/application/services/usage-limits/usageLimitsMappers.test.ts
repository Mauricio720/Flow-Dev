import { describe, expect, it } from "vitest";
import { UsageLimitsReadError } from "../../usage-limits/usageLimitsProbe";
import claudeApiKey from "./fixtures/claude-api-key.json";
import claudePro from "./fixtures/claude-pro.json";
import codexFree from "./fixtures/codex-free.json";
import codexTwoLimits from "./fixtures/codex-two-limits.json";
import { mapClaudeUsage } from "./claudeUsageMapper";
import { mapCodexRateLimits } from "./codexRateLimitsMapper";
import { windowLabelForMinutes } from "./usageWindowRules";

const FORMAT_ERROR = "Formato de resposta não reconhecido";
const FORBIDDEN_FIELDS = ["accountId", "planType", "subscription_type", "rateLimitUpsell", "ana.exemplo@example.com", "acct-ficticia", "plus", "pro\""];

function claudeWith(limits: Record<string, unknown>) {
  return { rate_limits_available: true, rate_limits: limits };
}

describe("windowLabelForMinutes", () => {
  it.each([
    [300, "Janela de 5 h"],
    [10_080, "Semana"],
    [2880, "2 dias"],
    [43_200, "30 dias"],
    [120, "Janela de 2 h"],
    [90, "Janela de 90 min"],
    [null, "Janela"],
  ])("V-01d labels %s minutes as %s", (minutes, label) => {
    expect(windowLabelForMinutes(minutes)).toBe(label);
  });
});

describe("usage percentages", () => {
  it.each([[99.6, 99], [130, 100], [-2, 0], [0, 0], [100, 100]])("V-01f turns %s into %s", (utilization, expected) => {
    const view = mapClaudeUsage(claudeWith({ five_hour: { utilization, resets_at: null } }));
    expect(view).toMatchObject({ available: true, windows: [{ label: "Janela de 5 h", usedPercent: expected, resetsAt: null }] });
  });
});

describe("unrecognized responses", () => {
  it.each([[{ rate_limits_available: true }], [{ rate_limits_available: true, rate_limits: {} }], [null], ["texto"], [{ novo: 1 }]])("V-01h rejects the Claude shape %j", (raw) => {
    expect(() => mapClaudeUsage(raw)).toThrow(new UsageLimitsReadError(FORMAT_ERROR));
  });

  it.each([[null], [{ rateLimits: null, rateLimitsByLimitId: null }], [{ limits: [] }]])("V-01h rejects the Codex shape %j", (raw) => {
    expect(() => mapCodexRateLimits(raw)).toThrow(new UsageLimitsReadError(FORMAT_ERROR));
  });
});

describe("privacy of the stored reading", () => {
  it("V-02f keeps identity, plan and account identifiers out of every mapped fixture", () => {
    const outputs = [mapClaudeUsage(claudePro), mapClaudeUsage(claudeApiKey), mapCodexRateLimits(codexFree), mapCodexRateLimits(codexTwoLimits)].map((view) => JSON.stringify(view));
    for (const output of outputs) for (const forbidden of FORBIDDEN_FIELDS) expect(output).not.toContain(forbidden);
  });
});
