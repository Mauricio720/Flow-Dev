import { render, screen } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { ExtraUsage, UsageLimitsState } from "@/lib/agentAccounts/usageLimitsContract";
import { LIMITS_NOW, WEEK_WINDOW, readLimitsOf } from "@/test/agentAccounts";
import { UsageLimitsPanel } from "./UsageLimitsPanel";

const CLAUDE_EXTRA = { provider: "claude" as const, enabled: true, usedCredits: 1250, monthlyLimit: 5000, utilization: 25, currency: "USD", decimals: 2 };

beforeAll(() => { process.env.TZ = "America/Sao_Paulo"; });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(LIMITS_NOW);
});

function textOf(state: UsageLimitsState) {
  const view = render(<UsageLimitsPanel state={state} />);
  const content = view.container.textContent ?? "";
  view.unmount();
  return content;
}

function withExtra(extra: ExtraUsage) {
  return readLimitsOf({ limits: { available: true, windows: [WEEK_WINDOW], extra } });
}

describe("usage limits panel extra usage", () => {
  it("V-10g shows the Claude extra usage in the informed currency and decimals", () => {
    expect(textOf(withExtra(CLAUDE_EXTRA))).toContain("Uso adicional · 12,50 de 50,00 USD (25%) neste mês");
    expect(textOf(withExtra({ ...CLAUDE_EXTRA, enabled: false }))).toContain("Uso adicional · desligado");
    expect(textOf(withExtra({ ...CLAUDE_EXTRA, currency: null }))).toContain("Uso adicional · 12,50 de 50,00 (25%) neste mês");
  });

  it("V-10g shows the Codex credits and spend limit", () => {
    const spendLimit = { limit: "40", used: "10", resetsAt: "2027-01-01T12:00:00.000Z" };
    render(<UsageLimitsPanel state={withExtra({ provider: "codex", credits: { hasCredits: true, unlimited: false, balance: "120" }, spendLimit })} />);
    expect(screen.getByText("Créditos · saldo 120")).toBeDefined();
    expect(screen.getByText("Limite de gasto · 10 de 40 · reinicia 01/01")).toBeDefined();
  });

  it.each([
    [{ hasCredits: true, unlimited: true, balance: null }, "Créditos · ilimitado"],
    [{ hasCredits: false, unlimited: false, balance: null }, "Créditos · sem créditos"],
  ])("V-10g shows Codex credits %o", (credits, expected) => {
    expect(textOf(withExtra({ provider: "codex", credits, spendLimit: null }))).toContain(expected);
  });
});
