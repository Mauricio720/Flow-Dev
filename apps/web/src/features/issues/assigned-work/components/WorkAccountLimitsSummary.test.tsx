import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { LIMITS_NOW, WEEK_WINDOW, readLimitsOf, shownLimits } from "@/test/agentAccounts";
import { T } from "@/test/tasks";
import { PERSONAL, chosen, defaultChoice, workAccountsOf, workLimitsOf } from "@/test/workAccounts";
import { WorkAccountsScope } from "./WorkAccountsScope";
import { WorkAccountsSection } from "./WorkAccountsSection";

const get = vi.mocked(trpc.tasks.workAccounts.get.query);
const set = vi.mocked(trpc.tasks.workAccounts.set.mutate);
const limits = vi.mocked(trpc.tasks.workAccounts.limits.query);
const PERSONAL_CHOSEN = workAccountsOf({ choices: [chosen(PERSONAL), defaultChoice("codex")], options: { claude: [PERSONAL], codex: [] }, version: 1 });
const DEFAULT_LOGIN_LIMITS = readLimitsOf({ limits: { available: true, windows: [{ ...WEEK_WINDOW, usedPercent: 40 }], extra: null } });

beforeAll(() => { process.env.TZ = "America/Sao_Paulo"; });

beforeEach(() => {
  vi.useFakeTimers({ now: LIMITS_NOW });
});

async function settle(milliseconds = 0) {
  await act(async () => { await vi.advanceTimersByTimeAsync(milliseconds); });
}

async function renderSection() {
  render(<WorkAccountsScope taskId={T} operate><WorkAccountsSection /></WorkAccountsScope>);
  await settle();
}

function claudeSummary() {
  return screen.getByRole("group", { name: "Limites do Claude Code" });
}

describe("V-11 limits of the chosen work account", () => {
  it("V-11a summarizes the windows of the chosen account and when they were read", async () => {
    get.mockResolvedValue(PERSONAL_CHOSEN);
    limits.mockResolvedValue(workLimitsOf());
    await renderSection();
    expect(limits).toHaveBeenCalledWith({ taskId: T });
    expect(shownLimits(claudeSummary())).toEqual(["Janela de 5 h · 14% · reinicia hoje às 18:49", "Semana · 18% · reinicia ter., 22/12 às 10:59"]);
    expect(within(claudeSummary()).getByText("Lido às 16:02")).toBeDefined();
    expect(screen.getByRole("group", { name: "Limites do Codex" }).textContent).toBe("Codex não encontrado nesta máquina");
  });

  it("V-11b shows the default login summary after the choice is saved", async () => {
    get.mockResolvedValueOnce(PERSONAL_CHOSEN);
    get.mockResolvedValue(workAccountsOf({ options: { claude: [PERSONAL], codex: [] }, version: 2 }));
    set.mockResolvedValue(defaultChoice("claude"));
    limits.mockResolvedValueOnce(workLimitsOf());
    limits.mockResolvedValue(workLimitsOf({ claude: DEFAULT_LOGIN_LIMITS }));
    await renderSection();
    fireEvent.change(screen.getByRole("combobox", { name: "Conta do Claude Code" }), { target: { value: "" } });
    await settle();
    expect(set).toHaveBeenCalledWith({ taskId: T, provider: "claude", accountId: null, version: 1 });
    expect(limits).toHaveBeenCalledTimes(2);
    expect(shownLimits(claudeSummary())).toEqual(["Semana · 40% · reinicia ter., 22/12 às 10:59"]);
    expect(claudeSummary().textContent).not.toContain("14%");
  });

  it("V-11c asks for the limits again at 30 s", async () => {
    get.mockResolvedValue(PERSONAL_CHOSEN);
    limits.mockResolvedValueOnce(workLimitsOf());
    limits.mockResolvedValue(workLimitsOf({ claude: DEFAULT_LOGIN_LIMITS }));
    await renderSection();
    await settle(29_000);
    expect(limits).toHaveBeenCalledTimes(1);
    await settle(1_000);
    expect(limits).toHaveBeenCalledTimes(2);
    expect(shownLimits(claudeSummary())).toEqual(["Semana · 40% · reinicia ter., 22/12 às 10:59"]);
  });

  it("CA-17 keeps the bars next to a reading failure", async () => {
    get.mockResolvedValue(PERSONAL_CHOSEN);
    limits.mockResolvedValue(workLimitsOf({ claude: readLimitsOf({ failedAt: "2026-12-16T18:00:00.000Z", failure: "tempo esgotado" }) }));
    await renderSection();
    expect(shownLimits(claudeSummary())).toHaveLength(2);
    expect(within(claudeSummary()).getByText("Não foi possível atualizar às 15:00: tempo esgotado")).toBeDefined();
  });
});
