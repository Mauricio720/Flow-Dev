import { describe, expect, it } from "vitest";
import claudeApiKey from "./fixtures/claude-api-key.json";
import claudePro from "./fixtures/claude-pro.json";
import { mapClaudeUsage } from "./claudeUsageMapper";

const FIVE_HOUR = { label: "Janela de 5 h", usedPercent: 14, resetsAt: "2026-12-16T18:49:00.000Z", minutes: 300 };
const WEEK = { label: "Semana", usedPercent: 18, resetsAt: "2026-12-22T10:59:00.000Z", minutes: 10_080 };
const EXTRA_ON = { is_enabled: true, monthly_limit: 50, used_credits: 12.5, utilization: 25, currency: "USD", decimal_places: 2 };

function withExtra(extra: unknown) {
  return { ...claudePro, rate_limits: { ...claudePro.rate_limits, extra_usage: extra } };
}

describe("mapClaudeUsage windows", () => {
  it("V-01a maps a Pro response to the 5 h window followed by the week", () => {
    expect(mapClaudeUsage(claudePro)).toMatchObject({ available: true, windows: [FIVE_HOUR, WEEK] });
  });

  it("V-01e reports a login without subscription limits", () => {
    expect(mapClaudeUsage(claudeApiKey)).toEqual({ available: false, reason: "no_subscription_limits" });
  });

  it("V-01g puts the general week before the model weeks and names the model-scoped one", () => {
    const limits = { seven_day: { utilization: 20, resets_at: null }, seven_day_opus: { utilization: 50, resets_at: null }, model_scoped: [{ display_name: "Sonnet 4.5", utilization: 70, resets_at: null }] };
    const view = mapClaudeUsage({ rate_limits_available: true, rate_limits: limits });
    expect(view).toMatchObject({ windows: [{ label: "Semana", usedPercent: 20 }, { label: "Semana · Opus", usedPercent: 50 }, { label: "Semana · Sonnet 4.5", usedPercent: 70 }] });
  });

  it("does not repeat a model week reported both by key and by name", () => {
    const limits = { seven_day_opus: { utilization: 50, resets_at: null }, model_scoped: [{ display_name: "Opus", utilization: 50, resets_at: null }] };
    const view = mapClaudeUsage({ rate_limits_available: true, rate_limits: limits });
    expect(view).toMatchObject({ windows: [{ label: "Semana · Opus" }] });
    expect(view.available && view.windows).toHaveLength(1);
  });
});

describe("mapClaudeUsage extra usage", () => {
  it("V-02a maps enabled extra usage with currency and decimals", () => {
    expect(mapClaudeUsage(withExtra(EXTRA_ON))).toMatchObject({ extra: { provider: "claude", enabled: true, usedCredits: 12.5, monthlyLimit: 50, utilization: 25, currency: "USD", decimals: 2 } });
  });

  it("V-02b maps disabled extra usage", () => {
    expect(mapClaudeUsage(claudePro)).toMatchObject({ extra: { provider: "claude", enabled: false, usedCredits: null, monthlyLimit: null } });
  });

  it("V-02e keeps extra usage without currency as null", () => {
    const { currency: _currency, ...withoutCurrency } = EXTRA_ON;
    expect(mapClaudeUsage(withExtra(withoutCurrency))).toMatchObject({ extra: { enabled: true, currency: null, usedCredits: 12.5 } });
  });
});
