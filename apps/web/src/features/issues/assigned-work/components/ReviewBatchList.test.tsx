import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OPUS_MAX } from "@/test/terminal";
import type { ReviewBatchView } from "../reviewContract";
import { ReviewBatchList } from "./ReviewBatchList";

const STATES: ReviewBatchView["state"][] = ["pending", "running", "failed", "done", "skipped"];

function batchOf(position: number, patch: Partial<ReviewBatchView> = {}): ReviewBatchView {
  return { position, number: position, label: "backend", complexity: "medium", findings: `Achado ${position}`, choice: OPUS_MAX, state: "pending", sessionId: null, ...patch };
}

function itemsOf(round: number) {
  return within(screen.getByRole("list", { name: `Lotes da rodada ${round}` })).getAllByRole("listitem");
}

describe("ReviewBatchList", () => {
  it("V-12d shows each batch with number, type, complexity, findings, choice and state", () => {
    render(<ReviewBatchList round={1} batches={STATES.map((state, index) => batchOf(index + 1, { state }))} />);
    const items = itemsOf(1);
    expect(items.map((item) => item.textContent)).toEqual([
      "Lote 1 · backendmediumNa filaAchado 1Claude Code · Opus · Máximo",
      "Lote 2 · backendmediumExecutandoAchado 2Claude Code · Opus · Máximo",
      "Lote 3 · backendmediumFalhouAchado 3Claude Code · Opus · Máximo",
      "Lote 4 · backendmediumConcluídoAchado 4Claude Code · Opus · Máximo",
      "Lote 5 · backendmediumNão executadoAchado 5Claude Code · Opus · Máximo",
    ]);
  });

  it("V-12d renders the findings and the type of the report as literal text", () => {
    const { container } = render(<ReviewBatchList round={2} batches={[batchOf(1, { label: "<i>tipo</i>", findings: "<b>x</b> $(rm -rf /)" })]} />);
    expect(within(itemsOf(2)[0]!).getByText("<b>x</b> $(rm -rf /)")).toBeDefined();
    expect(within(itemsOf(2)[0]!).getByText("Lote 1 · <i>tipo</i>")).toBeDefined();
    expect(container.querySelector("b, i")).toBeNull();
  });

  it("V-12d names the whole report and hides an empty list", () => {
    const { rerender } = render(<ReviewBatchList round={1} batches={[batchOf(1, { number: null, label: "(padrão)", complexity: null, findings: "", state: "running" })]} />);
    expect(itemsOf(1).map((item) => item.textContent)).toEqual(["Relatório inteiroExecutandoClaude Code · Opus · Máximo"]);
    rerender(<ReviewBatchList round={1} batches={[]} />);
    expect(screen.queryByRole("list")).toBeNull();
  });
});
