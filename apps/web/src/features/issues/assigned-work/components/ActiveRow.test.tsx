import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { P } from "@/test/tasks";
import { activeItemOf, progressOf } from "@/test/work";
import { ActiveRow } from "./ActiveRow";

const analyzingItem = activeItemOf({ stage: "in_progress", progress: progressOf({ stageState: "current" }) });

function renderRow(item = analyzingItem) {
  render(<ul aria-label="Linhas"><ActiveRow projectId={P} item={item} operator /></ul>);
  return within(screen.getByRole("list", { name: "Linhas" })).getAllByRole("listitem")[0]!;
}

function momentsOf(row: HTMLElement) {
  return Array.from(row.querySelectorAll("time"), (time) => time.getAttribute("datetime"));
}

describe("ActiveRow", () => {
  it("shows the planning state and what happens next", () => {
    const row = renderRow();
    expect(row.textContent).toContain("Planejamento · Em andamento");
    expect(row.textContent).toContain("O agente de planejamento está analisando a Issue");
  });

  it("shows the approved route", () => {
    const row = renderRow(activeItemOf({ stage: "approved", progress: progressOf({ route: "direct_execution", stageState: "done" }) }));
    expect(row.textContent).toContain("Execução direta");
    expect(row.textContent).toContain("Rota do planejamento aprovada");
  });

  it("V-07a shows when the work was claimed and when it last moved", () => {
    const row = renderRow(activeItemOf({ claimedAt: "2026-11-25T13:57:00.000Z", lastActivityAt: "2026-11-27T17:10:00.000Z" }));
    expect(row.textContent).toMatch(/reivindicada em .+ · atualizada em /);
    expect(momentsOf(row)).toEqual(["2026-11-25T13:57:00.000Z", "2026-11-27T17:10:00.000Z"]);
  });

  it("V-07b shows both dates when nothing happened after the claim", () => {
    const row = renderRow(activeItemOf({ claimedAt: "2026-11-25T13:57:00.000Z", lastActivityAt: "2026-11-25T13:57:00.000Z" }));
    expect(row.textContent).toContain("atualizada em");
    expect(momentsOf(row)).toEqual(["2026-11-25T13:57:00.000Z", "2026-11-25T13:57:00.000Z"]);
  });
});
