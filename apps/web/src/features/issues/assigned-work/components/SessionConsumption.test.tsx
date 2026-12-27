import { act, render, screen, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { LIMITS_NOW, readLimitsOf, shownLimits } from "@/test/agentAccounts";
import { sessionOf } from "@/test/execution";
import { P, T } from "@/test/tasks";
import { workAccountsOf } from "@/test/workAccounts";
import { SessionDialogPanel } from "./SessionDialogPanel";
import { WorkAccountsScope } from "./WorkAccountsScope";

const sessionLimits = vi.mocked(trpc.tasks.workAccounts.sessionLimits.query);
const TOKENS = { input: 1200, cacheRead: 250_000, cacheWrite: 8000, output: 3400, total: 262_600, at: "2026-12-16T19:02:00.000Z" };
const SESSION = sessionOf({ runtime: "terminal", status: "ended", tokens: TOKENS });

async function mount(reader = false) {
  render(<WorkAccountsScope taskId={T} operate={!reader}><SessionDialogPanel scope={{ projectId: P, taskId: T }} session={SESSION} reader={reader} /></WorkAccountsScope>);
  await act(async () => { await vi.advanceTimersByTimeAsync(0); });
  return within(screen.getByRole("region", { name: "Consumo da sessão" }));
}

beforeAll(() => { process.env.TZ = "America/Sao_Paulo"; });

beforeEach(() => {
  vi.useFakeTimers({ now: LIMITS_NOW });
  vi.mocked(trpc.tasks.workAccounts.get.query).mockResolvedValue(workAccountsOf());
  sessionLimits.mockResolvedValue(readLimitsOf());
});

describe("SessionConsumption", () => {
  it("CA-05 shows the operator the windows and the resets of the account of the session", async () => {
    const consumption = await mount();
    expect(sessionLimits).toHaveBeenCalledWith({ taskId: T, sessionId: SESSION.id });
    expect(shownLimits(consumption.getByRole("group", { name: "Limites da conta" }))).toEqual(["Janela de 5 h · 14% · reinicia hoje às 18:49", "Semana · 18% · reinicia ter., 22/12 às 10:59"]);
  });

  it("CA-06 CA-08 shows a reader the tokens and neither asks for nor shows the limits", async () => {
    const consumption = await mount(true);
    expect(consumption.getByText("262.600")).toBeDefined();
    expect(consumption.queryByRole("group", { name: "Limites da conta" })).toBeNull();
    expect(sessionLimits).not.toHaveBeenCalled();
  });

  it("CA-06 shows no limits when the account belongs to another person", async () => {
    sessionLimits.mockResolvedValue(null);
    expect((await mount()).queryByRole("group", { name: "Limites da conta" })).toBeNull();
  });

  it("CA-17 keeps the tokens when the limits request fails", async () => {
    sessionLimits.mockRejectedValue(new Error("offline"));
    const consumption = await mount();
    expect(consumption.getByText("262.600")).toBeDefined();
    expect(consumption.queryByRole("group", { name: "Limites da conta" })).toBeNull();
  });
});
