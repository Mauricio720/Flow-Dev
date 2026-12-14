import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { cycleOf, findingOf, reviewContentOf, roundOf } from "@/test/review";
import { OPUS_MAX } from "@/test/terminal";
import { ReviewRounds } from "./ReviewRounds";

const BATCH = { position: 1, number: 1, label: "backend", complexity: "high", findings: "B-1", choice: OPUS_MAX, state: "done" as const, sessionId: null };
const CONTENT = reviewContentOf({ findings: [findingOf("B-1", "blocking")] });
const follows = (first: Node, second: Node) => Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);

function mountRound(round: ReturnType<typeof roundOf>) {
  render(<ReviewRounds cycle={cycleOf({ state: "executing", rounds: [round] })} rounds={{ selectedRound: round.number, select: () => undefined, report: { content: CONTENT, failed: false } }} />);
  return screen.getByRole("article", { name: "Rodada da revisão" });
}

describe("Review rounds", () => {
  it("CA-05 puts the batches of the round between the summary and the full report", () => {
    const article = mountRound(roundOf(1, { batches: [BATCH] }));
    const batches = within(article).getByRole("list", { name: "Lotes da rodada 1" });
    expect(within(batches).getByRole("listitem").textContent).toBe("Lote 1 · backendhighConcluídoB-1Claude Code · Opus · Máximo");
    expect(follows(within(article).getByRole("list", { name: "Achados" }), batches)).toBe(true);
    expect(follows(batches, within(article).getByText("Ver relatório completo"))).toBe(true);
  });

  it("CA-05 shows no batch block in a round without batches", () => {
    const article = mountRound(roundOf(1));
    expect(within(article).queryByRole("list", { name: /^Lotes da rodada/ })).toBeNull();
  });

  it("CA-01 opens no round when none has a verdict and a report", () => {
    render(<ReviewRounds cycle={cycleOf({ rounds: [roundOf(1, { verdict: null })] })} rounds={{ selectedRound: null, select: () => undefined, report: { content: null, failed: false } }} />);
    expect(screen.queryByRole("article", { name: "Rodada da revisão" })).toBeNull();
    expect(within(screen.getByRole("list", { name: "Rodadas" })).queryByRole("button")).toBeNull();
  });
});
