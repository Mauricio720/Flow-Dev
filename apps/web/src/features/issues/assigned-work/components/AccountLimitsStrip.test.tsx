import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { UsageLimitsState } from "@/lib/agentAccounts/usageLimitsContract";
import { trpc } from "@/lib/trpc/client";
import { LIMITS_NOW, WEEK_WINDOW, readLimitsOf, shownLimits } from "@/test/agentAccounts";
import { T } from "@/test/tasks";
import { CODEX_B, PERSONAL, chosen, workAccountsOf, workLimitsOf } from "@/test/workAccounts";
import { useAccountLimitsBanner } from "../hooks/useAccountLimitsBanner";
import { WorkAccountsScope } from "./WorkAccountsScope";

const get = vi.mocked(trpc.tasks.workAccounts.get.query);
const limits = vi.mocked(trpc.tasks.workAccounts.limits.query);
const FORTY_PERCENT = readLimitsOf({ limits: { available: true, windows: [{ ...WEEK_WINDOW, usedPercent: 40 }], extra: null } });
const FAILURE = { failedAt: "2026-12-16T18:00:00.000Z", failure: "tempo esgotado" };

const Banner = () => <>{useAccountLimitsBanner(vi.fn())}</>;
const strip = () => screen.getByRole("region", { name: "Limites das contas em uso" });
const toggle = () => within(strip()).getByRole("button", { name: "Ver limites" });

async function settle(milliseconds = 0) {
  await act(async () => { await vi.advanceTimersByTimeAsync(milliseconds); });
}

async function mount() {
  render(<WorkAccountsScope taskId={T} operate><Banner /></WorkAccountsScope>);
  await settle();
}

beforeEach(() => {
  process.env.TZ = "America/Sao_Paulo";
  vi.useFakeTimers({ now: LIMITS_NOW });
  get.mockResolvedValue(workAccountsOf({ choices: [chosen(PERSONAL), chosen(CODEX_B)], version: 1 }));
  limits.mockResolvedValue(workLimitsOf({ codex: FORTY_PERCENT }));
});

describe("AccountLimitsStrip", () => {
  it("CA-01 shows the provider, the account and every window of both accounts", async () => {
    await mount();
    expect(within(strip()).getAllByRole("group").map((group) => group.getAttribute("aria-label"))).toEqual(["Claude Code · Pessoal", "Codex · Codex B"]);
    expect(shownLimits(strip())).toEqual(["Janela de 5 h · 14%", "Semana · 18%", "Semana · 40%"]);
  });

  it("CA-01 names the default login when no account was chosen", async () => {
    get.mockResolvedValue(workAccountsOf());
    await mount();
    expect(within(strip()).getAllByRole("group").map((group) => group.getAttribute("aria-label"))).toEqual(["Claude Code · Login padrão desta máquina", "Codex · Login padrão desta máquina"]);
  });

  it("CA-21 writes the whole account name while collapsed and while open", async () => {
    const label = "Conta compartilhada da equipe de plataforma e infraestrutura";
    get.mockResolvedValue(workAccountsOf({ choices: [chosen({ ...PERSONAL, label }), chosen(CODEX_B)], version: 1 }));
    await mount();
    const group = within(strip()).getByRole("group", { name: `Claude Code · ${label}` });
    expect(within(group).getByText(`Claude Code · ${label}`)).toBeDefined();
    fireEvent.click(toggle());
    expect(within(strip()).getByText(`Claude Code · ${label}`)).toBeDefined();
    expect(within(strip()).getByText("Codex · Codex B")).toBeDefined();
  });

  it("CA-02 CA-18 opens and closes the reset and the reading time and tells its state", async () => {
    await mount();
    expect(toggle().getAttribute("aria-expanded")).toBe("false");
    expect(strip().textContent).not.toContain("Lido às");
    fireEvent.click(toggle());
    expect(toggle().getAttribute("aria-expanded")).toBe("true");
    const claudeGroup = within(strip()).getByRole("group", { name: "Claude Code · Pessoal" });
    const claude = within(claudeGroup);
    expect(shownLimits(claudeGroup)[0]).toBe("Janela de 5 h · 14% · reinicia hoje às 18:49");
    expect(claude.getByText(/^Janela de 5 h, 14% usado, reinicia .*, às 18:49$/)).toBeDefined();
    expect(claude.getByText("Lido às 16:02")).toBeDefined();
    fireEvent.click(toggle());
    expect(toggle().getAttribute("aria-expanded")).toBe("false");
    expect(strip().textContent).not.toContain("Lido às");
  });

  it.each<[string, UsageLimitsState]>([
    ["Faça login para ver os limites", { state: "needs_login" }],
    ["Lendo os limites…", { state: "pending", failedAt: null, failure: null }],
    ["Codex não encontrado nesta máquina", { state: "not_installed" }],
    ["Este login não tem limites de assinatura", readLimitsOf({ limits: { available: false } as never })],
    ["Não foi possível atualizar às 15:00: tempo esgotado", { state: "pending", ...FAILURE }],
  ])("CA-03 shows %s when there is no percentage", async (text, state) => {
    limits.mockResolvedValue(workLimitsOf({ codex: state }));
    await mount();
    expect(within(strip()).getByText(text, { exact: false })).toBeDefined();
  });

  it("CA-03 keeps the previous numbers next to a reading failure", async () => {
    limits.mockResolvedValue(workLimitsOf({ claude: readLimitsOf(FAILURE) }));
    await mount();
    expect(shownLimits(strip()).slice(0, 2)).toEqual(["Janela de 5 h · 14%", "Semana · 18%"]);
    expect(strip().textContent).toContain("Não foi possível atualizar às 15:00: tempo esgotado");
  });

  it("CA-04 CA-17 asks again at 30 s and keeps the numbers when the request fails", async () => {
    limits.mockResolvedValueOnce(workLimitsOf()).mockRejectedValueOnce(new Error("offline")).mockResolvedValue(workLimitsOf({ claude: FORTY_PERCENT }));
    await mount();
    await settle(30_000);
    expect(limits).toHaveBeenCalledTimes(2);
    expect(shownLimits(strip()).slice(0, 2)).toEqual(["Janela de 5 h · 14%", "Semana · 18%"]);
    await settle(30_000);
    expect(shownLimits(strip())[0]).toBe("Semana · 40%");
  });

  it("CA-06 asks for nothing and shows nothing to a reader", async () => {
    render(<WorkAccountsScope taskId={T} operate={false}><Banner /></WorkAccountsScope>);
    await settle(30_000);
    expect(screen.queryByRole("region", { name: "Limites das contas em uso" })).toBeNull();
    expect(limits).not.toHaveBeenCalled();
  });
});
