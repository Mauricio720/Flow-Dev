import { act, render, screen, within } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { AccountUsageLimits } from "@/lib/agentAccounts/usageLimitsContract";
import { trpc } from "@/lib/trpc/client";
import { LIMITS_NOW, WEEK_WINDOW, accountOf, readLimitsOf } from "@/test/agentAccounts";
import { AgentAccountsPage } from "./AgentAccountsPage";

const limits = vi.mocked(trpc.agentAccounts.limits.query);
const WEEK_AT_40 = readLimitsOf({ limits: { available: true, windows: [{ ...WEEK_WINDOW, usedPercent: 40 }], extra: null } });
const NO_SUBSCRIPTION = readLimitsOf({ limits: { available: false, reason: "no_subscription_limits" } });

beforeAll(() => { process.env.TZ = "America/Sao_Paulo"; });

function limitsOf(patch: Partial<AccountUsageLimits> = {}): AccountUsageLimits {
  return { accounts: [], defaultLogin: { claude: WEEK_AT_40, codex: { state: "not_installed" } }, ...patch };
}

async function renderPage(initial: Parameters<typeof AgentAccountsPage>[0]["initial"] = []) {
  vi.useFakeTimers({ now: LIMITS_NOW });
  render(<AgentAccountsPage initial={initial} />);
  await act(async () => { await vi.advanceTimersByTimeAsync(0); });
  return screen.getByRole("region", { name: "Login padrão desta máquina" });
}

function providerOf(card: HTMLElement, name: string) {
  return within(card).getByRole("group", { name });
}

describe("V-10i default login card", () => {
  it("shows the Claude windows without identity and tells that Codex is missing", async () => {
    limits.mockResolvedValue(limitsOf());
    const card = await renderPage();
    expect(within(providerOf(card, "Claude Code")).getByText("Semana · 40% · reinicia ter., 22/12 às 10:59")).toBeDefined();
    expect(within(providerOf(card, "Codex")).getByText("Codex não encontrado nesta máquina")).toBeDefined();
    expect(card.textContent).not.toContain("@");
    expect(card.textContent).not.toContain("Plano");
  });

  it("tells that the login has no subscription limits", async () => {
    limits.mockResolvedValue(limitsOf({ defaultLogin: { claude: NO_SUBSCRIPTION, codex: { state: "not_installed" } } }));
    const card = await renderPage();
    expect(within(providerOf(card, "Claude Code")).getByText("Este login não tem limites de assinatura")).toBeDefined();
  });

  it("shows the limits of each account in its own row", async () => {
    const personal = accountOf("a1", { label: "Pessoal", status: "logged_in" });
    const loggedOut = accountOf("a2", { label: "Trabalho", status: "logged_out" });
    limits.mockResolvedValue(limitsOf({ accounts: [{ accountId: "a1", ...readLimitsOf() }, { accountId: "a2", ...readLimitsOf() }] }));
    await renderPage([personal, loggedOut]);
    const row = (name: string) => within(screen.getByRole("list", { name: "Contas cadastradas" })).getByRole("listitem", { name });
    expect(within(row("Pessoal")).getByText("Semana · 18% · reinicia ter., 22/12 às 10:59")).toBeDefined();
    expect(within(row("Trabalho")).getByText("Faça login para ver os limites")).toBeDefined();
    expect(row("Trabalho").textContent).not.toContain("%");
  });
});

describe("V-10j rereading the limits", () => {
  it("asks again at 30 s and not at 29 s", async () => {
    vi.mocked(trpc.agentAccounts.list.query).mockResolvedValue([]);
    limits.mockResolvedValueOnce(limitsOf());
    limits.mockResolvedValueOnce(limitsOf({ defaultLogin: { claude: NO_SUBSCRIPTION, codex: { state: "not_installed" } } }));
    const card = await renderPage();
    await act(async () => { await vi.advanceTimersByTimeAsync(29_000); });
    expect(limits).toHaveBeenCalledTimes(1);
    await act(async () => { await vi.advanceTimersByTimeAsync(1_000); });
    expect(limits).toHaveBeenCalledTimes(2);
    expect(within(providerOf(card, "Claude Code")).getByText("Este login não tem limites de assinatura")).toBeDefined();
  });
});
