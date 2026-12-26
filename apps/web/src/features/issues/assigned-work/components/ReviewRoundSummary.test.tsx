import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { openedMode } from "@/test/documentReading";
import { cycleOf, findingOf, reviewContentOf, roundOf } from "@/test/review";
import { P, T } from "@/test/tasks";
import type { ReviewContentView } from "../reviewContract";
import { ReviewRounds } from "./ReviewRounds";

const ROUND = roundOf(1, { verdict: "caveats" });

async function mountRound(content: ReviewContentView) {
  render(<ReviewRounds scope={{ projectId: P, taskId: T }} cycle={cycleOf({ state: "caveats", rounds: [ROUND] })} rounds={{ selectedRound: 1, select: () => undefined, report: { content, failed: false } }} />);
  await openedMode();
  return screen.getByRole("article", { name: "Rodada da revisão" });
}

const follows = (first: Node, second: Node) => Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);

describe("Review round summary", () => {
  it("CA-02 opens with the verdict, the reason and the counts of the severities found", async () => {
    const findings = [findingOf("B-1", "blocking"), findingOf("M-1", "minor"), findingOf("M-2", "minor")];
    const article = await mountRound(reviewContentOf({ reason: "Falta **validar** o login.", findings }));
    const ordered = ["Aprovada com ressalvas", "validar", "Bloqueante 1 · Menor 2", "Ver relatório completo"].map((text) => within(article).getByText(text));
    expect(ordered.slice(1).every((node, index) => follows(ordered[index]!, node))).toBe(true);
    expect(article.firstElementChild?.firstElementChild).toBe(ordered[0]);
    expect(within(article).queryByText(/Importante/)).toBeNull();
    expect(within(within(article).getByRole("list", { name: "Achados" })).getAllByRole("listitem")).toHaveLength(3);
  });

  it("CA-02 says there is no finding in the round instead of the counts", async () => {
    const article = await mountRound(reviewContentOf({ reason: "Tudo certo." }));
    expect(within(article).getByText("Nenhum achado nesta rodada.")).toBeTruthy();
    expect(within(article).queryByRole("list", { name: "Achados" })).toBeNull();
  });

  it("CA-04 shows O que depende de você after the findings", async () => {
    const article = await mountRound(reviewContentOf({ findings: [findingOf("I-1", "important")], pending: { kind: "operator", markdown: "- **Decisão:** escolher o texto." } }));
    const section = within(article).getByRole("region", { name: "O que depende de você" });
    expect(within(section).getByText("escolher o texto.", { exact: false })).toBeTruthy();
    expect(follows(within(article).getByRole("list", { name: "Achados" }), section)).toBe(true);
    expect(within(article).queryByText("Atualizações de spec a discutir")).toBeNull();
  });

  it("CA-04 shows Atualizações de spec a discutir with its title in older reports", async () => {
    const article = await mountRound(reviewContentOf({ pending: { kind: "spec", markdown: "- Registrar o texto singular." } }));
    expect(within(article).getByRole("region", { name: "Atualizações de spec a discutir" }).textContent).toContain("Registrar o texto singular.");
    expect(within(article).queryByText("O que depende de você")).toBeNull();
  });

  it("CA-07 leaves out the parts the report does not have, without an error", async () => {
    const article = await mountRound(reviewContentOf());
    expect(within(article).getByRole("heading", { name: "Aprovada com ressalvas" })).toBeTruthy();
    expect(within(article).queryByText("O que depende de você")).toBeNull();
    expect(within(article).queryByText("Atualizações de spec a discutir")).toBeNull();
    expect(within(article).queryByRole("alert")).toBeNull();
    expect(within(article).getByText("Ver relatório completo")).toBeTruthy();
  });
});
