import { render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";
import { LIMITS_NOW, WEEK_WINDOW, shownLimits } from "@/test/agentAccounts";
import { UsageLimitBar } from "./UsageLimitBar";

beforeAll(() => { process.env.TZ = "America/Sao_Paulo"; });

function renderBar(usedPercent: number, changes: { resetsAt?: string | null; compact?: boolean } = {}) {
  const { resetsAt = null, compact } = changes;
  render(<ul><UsageLimitBar window={{ ...WEEK_WINDOW, usedPercent, resetsAt }} now={LIMITS_NOW} compact={compact} /></ul>);
  const bar = screen.getByRole("listitem");
  return { bar, width: bar.querySelector<HTMLElement>("[data-limit-fill]")!.style.width };
}

describe("usage limit bar", () => {
  it.each([
    [0, "Semana · 0%", "Semana, 0% usado", "0%"],
    [69.9, "Semana · 69%", "Semana, 69% usado", "69%"],
    [70, "Semana · Atenção · 70%", "Semana, 70% usado, atenção", "70%"],
    [89.9, "Semana · Atenção · 89%", "Semana, 89% usado, atenção", "89%"],
    [90, "Semana · Crítico · 90%", "Semana, 90% usado, crítico", "90%"],
    [130, "Semana · Crítico · 100%", "Semana, 100% usado, crítico", "100%"],
  ])("CA-15 shows %s with its level in text and to screen readers", (used, shown, spoken, filled) => {
    const { bar, width } = renderBar(used);
    expect(shownLimits(document.body)).toEqual([shown]);
    expect(bar.getAttribute("aria-label")).toBe(spoken);
    expect(width).toBe(filled);
  });

  it("CA-14 writes the reset time, except in the compact bar", () => {
    const { bar } = renderBar(18, { resetsAt: WEEK_WINDOW.resetsAt });
    expect(shownLimits(document.body)).toEqual(["Semana · 18% · reinicia ter., 22/12 às 10:59"]);
    expect(bar.getAttribute("aria-label")).toBe("Semana, 18% usado, reinicia terça-feira, 22 de dezembro, às 10:59");
  });

  it("CA-14 keeps the reset for screen readers in the compact bar", () => {
    const { bar } = renderBar(18, { resetsAt: WEEK_WINDOW.resetsAt, compact: true });
    expect(shownLimits(document.body)).toEqual(["Semana · 18%"]);
    expect(bar.getAttribute("aria-label")).toContain("reinicia terça-feira");
  });
});
