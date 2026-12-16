import { describe, expect, it } from "vitest";
import codexFree from "./fixtures/codex-free.json";
import codexTwoLimits from "./fixtures/codex-two-limits.json";
import { mapCodexRateLimits } from "./codexRateLimitsMapper";

describe("mapCodexRateLimits windows", () => {
  it("V-01b maps a free plan to one 30 day window and invents no 5 h or week window", () => {
    expect(mapCodexRateLimits(codexFree)).toMatchObject({ available: true, windows: [{ label: "30 dias", usedPercent: 100, resetsAt: "2027-01-01T00:00:00.000Z", minutes: 43_200 }] });
    const labels = (mapCodexRateLimits(codexFree) as { windows: Array<{ label: string }> }).windows.map((window) => window.label);
    expect(labels).not.toContain("Janela de 5 h");
    expect(labels).not.toContain("Semana");
  });

  it("V-01c names windows of the other limits after the limit and orders by duration", () => {
    const view = mapCodexRateLimits(codexTwoLimits) as { windows: Array<{ label: string; usedPercent: number }> };
    expect(view.windows.map((window) => [window.label, window.usedPercent])).toEqual([["Janela de 5 h", 12], ["gpt-5-codex · Janela de 5 h", 55], ["Semana", 30]]);
  });
});

describe("mapCodexRateLimits extra usage", () => {
  it("V-02c maps unlimited credits and a credit balance", () => {
    const unlimited = { ...codexTwoLimits, rateLimits: { ...codexTwoLimits.rateLimits, credits: { hasCredits: true, unlimited: true, balance: null } } };
    expect(mapCodexRateLimits(unlimited)).toMatchObject({ extra: { provider: "codex", credits: { unlimited: true, balance: null } } });
    expect(mapCodexRateLimits(codexTwoLimits)).toMatchObject({ extra: { credits: { hasCredits: true, unlimited: false, balance: "120" } } });
  });

  it("V-02d maps the spend limit with its reset", () => {
    expect(mapCodexRateLimits(codexTwoLimits)).toMatchObject({ extra: { spendLimit: { limit: "40", used: "10", resetsAt: "2027-01-01T00:00:00.000Z" } } });
  });

  it("has no extra usage when the account reports neither credits nor a spend limit", () => {
    const bare = { ...codexFree, rateLimits: { ...codexFree.rateLimits, credits: null } };
    expect(mapCodexRateLimits({ ...bare, rateLimitsByLimitId: null })).toMatchObject({ extra: null });
  });
});
