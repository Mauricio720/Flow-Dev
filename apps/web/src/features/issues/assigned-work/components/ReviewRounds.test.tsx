import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { EXPERIENCE_TEXT, openedMode, openedRefs, readyView, serveDocument } from "@/test/documentReading";
import { cycleOf, findingOf, reviewContentOf, roundOf } from "@/test/review";
import { P, T } from "@/test/tasks";
import { OPUS_MAX } from "@/test/terminal";
import { ReviewRounds } from "./ReviewRounds";

const SCOPE = { projectId: P, taskId: T };
const BATCH = { position: 1, number: 1, label: "backend", complexity: "high", findings: "B-1", choice: OPUS_MAX, state: "done" as const, sessionId: null };
const CONTENT = reviewContentOf({ findings: [findingOf("B-1", "blocking")] });
const follows = (first: Node, second: Node) => Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);

async function mountRound(round: ReturnType<typeof roundOf>) {
  render(<ReviewRounds scope={SCOPE} cycle={cycleOf({ state: "executing", rounds: [round] })} rounds={{ selectedRound: round.number, select: () => undefined, report: { content: CONTENT, failed: false } }} />);
  await openedMode();
  return screen.getByRole("article", { name: "Rodada da revisão" });
}

describe("Review rounds", () => {
  it("CA-05 puts the batches of the round between the summary and the full report", async () => {
    const article = await mountRound(roundOf(1, { batches: [BATCH] }));
    const batches = within(article).getByRole("list", { name: "Lotes da rodada 1" });
    expect(within(batches).getByRole("listitem").textContent).toBe("Lote 1 · backendhighConcluídoB-1Claude Code · Opus · Máximo");
    expect(follows(within(article).getByRole("list", { name: "Achados" }), batches)).toBe(true);
    expect(follows(batches, within(article).getByText("Ver relatório completo"))).toBe(true);
  });

  it("CA-05 shows no batch block in a round without batches", async () => {
    const article = await mountRound(roundOf(1));
    expect(within(article).queryByRole("list", { name: /^Lotes da rodada/ })).toBeNull();
  });

  it("CA-01 opens no round when none has a verdict and a report", () => {
    render(<ReviewRounds scope={SCOPE} cycle={cycleOf({ rounds: [roundOf(1, { verdict: null })] })} rounds={{ selectedRound: null, select: () => undefined, report: { content: null, failed: false } }} />);
    expect(screen.queryByRole("article", { name: "Rodada da revisão" })).toBeNull();
    expect(within(screen.getByRole("list", { name: "Rodadas" })).queryByRole("button")).toBeNull();
  });

  it("CA-14 abre a experiência do relatório da rodada e mantém veredito, achados e lotes nos dois modos", async () => {
    serveDocument(readyView());
    const round = roundOf(1, { batches: [BATCH] });
    const article = await mountRound(round);
    const expectDecisions = () => {
      expect(within(article).getByRole("heading", { name: "Reprovada" })).toBeTruthy();
      expect(within(article).getByRole("list", { name: "Achados" })).toBeTruthy();
      expect(within(article).getByRole("list", { name: "Lotes da rodada 1" })).toBeTruthy();
    };
    expect(openedRefs()).toEqual([`work-document report:${T}:${round.reportVersionId}`]);
    expect(within(article).getByText(EXPERIENCE_TEXT)).toBeTruthy();
    expectDecisions();
    await userEvent.click(within(article).getByRole("tab", { name: "Texto" }));
    expect(within(article).getByText("Ver relatório completo")).toBeTruthy();
    expectDecisions();
  });

  it("CA-03 mostra só o texto de uma rodada sem versão guardada do relatório", () => {
    render(<ReviewRounds scope={SCOPE} cycle={cycleOf({ rounds: [roundOf(1, { reportVersionId: null })] })} rounds={{ selectedRound: 1, select: () => undefined, report: { content: CONTENT, failed: false } }} />);
    expect(screen.getByText("Ver relatório completo")).toBeTruthy();
    expect(screen.queryByRole("tab")).toBeNull();
  });
});
