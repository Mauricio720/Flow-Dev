import { act, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AccountUsageLimits, UsageLimitsState } from "@/lib/agentAccounts/usageLimitsContract";
import { trpc } from "@/lib/trpc/client";
import { LIMITS_NOW, accountOf, readLimitsOf, shownLimits } from "@/test/agentAccounts";
import { useSidebarLimits } from "../hooks/useSidebarLimits";
import { SidebarLimits } from "./SidebarLimits";

const limits = vi.mocked(trpc.agentAccounts.limits.query);
const list = vi.mocked(trpc.agentAccounts.list.query);
const BOTH_WINDOWS = ["Janela de 5 h · 14% · reinicia hoje às 18:49", "Semana · 18% · reinicia ter., 22/12 às 10:59"];
const FAILURE = { failedAt: "2026-12-16T18:00:00.000Z", failure: "tempo esgotado" };

function Harness() {
  return <SidebarLimits state={useSidebarLimits()} />;
}

function limitsOf(patch: Partial<AccountUsageLimits> = {}): AccountUsageLimits {
  return { accounts: [], defaultLogin: { claude: readLimitsOf(), codex: { state: "not_installed" } }, ...patch };
}

async function mount() {
  render(<Harness />);
  await act(async () => { await vi.advanceTimersByTimeAsync(0); });
}

const accountRow = (name: string) => screen.getByRole("listitem", { name });

beforeEach(() => {
  process.env.TZ = "America/Sao_Paulo";
  vi.useFakeTimers({ now: LIMITS_NOW });
});

describe("CA-16 sidebar limits", () => {
  it("shows the default login and the own accounts, with the link to manage them", async () => {
    limits.mockResolvedValue(limitsOf({ accounts: [{ accountId: "a1", ...readLimitsOf() }] }));
    list.mockResolvedValue([accountOf("a1", { label: "Pessoal", status: "logged_in" })]);
    await mount();
    expect(shownLimits(accountRow("Claude Code · Login padrão"))).toEqual(BOTH_WINDOWS);
    expect(shownLimits(accountRow("Claude Code · Pessoal"))).toEqual(BOTH_WINDOWS);
    expect(screen.getByRole("link", { name: "Ver Contas de IA" }).getAttribute("href")).toBe("/settings/ai-accounts");
  });

  it("asks for the account names only when a new account appears", async () => {
    limits.mockResolvedValue(limitsOf({ accounts: [{ accountId: "a1", ...readLimitsOf() }] }));
    list.mockResolvedValue([accountOf("a1", { label: "Pessoal" })]);
    await mount();
    await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
    expect(limits).toHaveBeenCalledTimes(2);
    expect(list).toHaveBeenCalledTimes(1);
  });
});

describe("CA-17 sidebar limits without a reading", () => {
  it.each<[string, UsageLimitsState]>([
    ["Faça login para ver os limites", { state: "needs_login" }],
    ["Lendo os limites…", { state: "pending", failedAt: null, failure: null }],
    ["Codex não encontrado nesta máquina", { state: "not_installed" }],
    ["Este login não tem limites de assinatura", readLimitsOf({ limits: { available: false, reason: "no_subscription_limits" } })],
    ["Não foi possível atualizar às 15:00: tempo esgotado", { state: "pending", ...FAILURE }],
  ])("explains %s without a bar", async (text, codex) => {
    limits.mockResolvedValue(limitsOf({ defaultLogin: { claude: readLimitsOf(), codex } }));
    await mount();
    const row = accountRow("Codex · Login padrão");
    expect(within(row).getByText(text)).toBeDefined();
    expect(shownLimits(row)).toEqual([]);
  });

  it("keeps the bars next to the failure of an old reading", async () => {
    limits.mockResolvedValue(limitsOf({ defaultLogin: { claude: readLimitsOf(FAILURE), codex: { state: "not_installed" } } }));
    await mount();
    const row = accountRow("Claude Code · Login padrão");
    expect(shownLimits(row)).toEqual(BOTH_WINDOWS);
    expect(within(row).getByText("Não foi possível atualizar às 15:00: tempo esgotado")).toBeDefined();
  });

  it("tells that the limits could not be read when the request fails", async () => {
    limits.mockRejectedValue(new Error("offline"));
    await mount();
    expect(screen.getByText("Não foi possível ler os limites agora.")).toBeDefined();
  });
});
