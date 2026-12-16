import { render, screen } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { UsageLimitsState } from "@/lib/agentAccounts/usageLimitsContract";
import { FIVE_HOUR_WINDOW, LIMITS_NOW, WEEK_WINDOW, readLimitsOf } from "@/test/agentAccounts";
import { UsageLimitsPanel } from "./UsageLimitsPanel";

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

function visibleWindows() {
  return screen.getAllByRole("listitem").map((item) => item.querySelector("[aria-hidden]")?.textContent);
}

describe("usage limits panel", () => {
  it("V-10b shows each window in the received order and when it was read", () => {
    render(<UsageLimitsPanel state={readLimitsOf()} />);
    expect(visibleWindows()).toEqual(["Janela de 5 h · 14% · reinicia hoje às 18:49", "Semana · 18% · reinicia ter., 22/12 às 10:59"]);
    expect(screen.getByText("Lido às 16:02")).toBeDefined();
  });

  it("V-10c shows only the 30-day window of a free Codex account", () => {
    const month = { label: "30 dias", usedPercent: 100, resetsAt: "2027-01-01T12:00:00.000Z", minutes: 43_200 };
    render(<UsageLimitsPanel state={readLimitsOf({ limits: { available: true, windows: [month], extra: null } })} />);
    expect(visibleWindows()).toEqual(["30 dias · 100% · reinicia sex., 01/01 às 09:00"]);
    expect(document.body.textContent).not.toContain("Janela de 5 h");
    expect(document.body.textContent).not.toContain("Semana");
  });

  it("V-10d asks for login without any number", () => {
    render(<UsageLimitsPanel state={{ state: "needs_login" }} />);
    expect(screen.getByText("Faça login para ver os limites")).toBeDefined();
    expect(document.body.textContent).not.toContain("%");
    expect(document.body.textContent).not.toContain("Lido");
  });

  it("V-10e keeps the previous numbers next to the failure", () => {
    render(<UsageLimitsPanel state={readLimitsOf({ failedAt: "2026-12-16T19:04:00.000Z", failure: "O provedor não respondeu a tempo" })} />);
    expect(visibleWindows()).toEqual(["Janela de 5 h · 14% · reinicia hoje às 18:49", "Semana · 18% · reinicia ter., 22/12 às 10:59"]);
    expect(screen.getByText("Lido às 16:02")).toBeDefined();
    expect(screen.getByText("Não foi possível atualizar às 16:04: O provedor não respondeu a tempo")).toBeDefined();
  });

  it("V-10e dates a reading from another day", () => {
    render(<UsageLimitsPanel state={readLimitsOf({ readAt: "2026-12-15T19:02:00.000Z" })} />);
    expect(screen.getByText("Lido em 15/12 às 16:02")).toBeDefined();
  });

  it("V-10f tells that the limits are being read, or only the failure", () => {
    expect(textOf({ state: "pending", failedAt: null, failure: null })).toBe("Lendo os limites…");
    const failed: UsageLimitsState = { state: "pending", failedAt: "2026-12-16T19:04:00.000Z", failure: "O provedor não respondeu a tempo" };
    expect(textOf(failed)).toBe("Não foi possível atualizar às 16:04: O provedor não respondeu a tempo");
  });

  it("V-10h names each window in full, with the percent also in text", () => {
    render(<UsageLimitsPanel state={readLimitsOf({ limits: { available: true, windows: [FIVE_HOUR_WINDOW, WEEK_WINDOW], extra: null } })} />);
    const week = screen.getByRole("listitem", { name: "Semana, 18% usado, reinicia terça-feira, 22 de dezembro, às 10:59" });
    expect(week.textContent).toContain("Semana · 18%");
    expect(screen.getByRole("listitem", { name: "Janela de 5 h, 14% usado, reinicia quarta-feira, 16 de dezembro, às 18:49" })).toBeDefined();
  });

  it("tells that a login has no subscription limits", () => {
    render(<UsageLimitsPanel state={readLimitsOf({ limits: { available: false, reason: "no_subscription_limits" } })} />);
    expect(screen.getByText("Este login não tem limites de assinatura")).toBeDefined();
    expect(screen.queryByRole("list")).toBeNull();
  });
});
