import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { openedMode } from "@/test/documentReading";
import { cycleOf, findingOf, reviewContentOf, roundOf } from "@/test/review";
import { P, T } from "@/test/tasks";
import type { ReviewRoundsState } from "../hooks/useReviewRounds";
import { ReviewRounds } from "./ReviewRounds";

const ROUND = roundOf(1);
const PATH = ROUND.reportPath!;
const CONTENT = reviewContentOf({ reason: "Falta validar o login.", findings: [findingOf("B-1", "blocking")] });

async function mountReport(report: ReviewRoundsState["report"]) {
  render(<ReviewRounds scope={{ projectId: P, taskId: T }} cycle={cycleOf({ state: "executing", rounds: [ROUND] })} rounds={{ selectedRound: 1, select: () => undefined, report }} />);
  await openedMode();
  return screen.getByRole("article", { name: "Rodada da revisão" });
}

const expectOnlyVerdictAnd = (article: HTMLElement, role: "status" | "alert", text: string) => {
  expect(within(article).getByRole(role).textContent).toBe(text);
  expect(within(article).getByRole("heading", { name: "Reprovada" })).toBeTruthy();
  expect(within(article).queryByRole("list", { name: "Achados" })).toBeNull();
  expect(within(article).queryByText("Nenhum achado nesta rodada.")).toBeNull();
  expect(article.querySelector("details")).toBeNull();
};

describe("Review full report", () => {
  it("CA-06 keeps the report collapsed and shows the path and the body without the frontmatter once opened", async () => {
    const article = await mountReport({ content: CONTENT, failed: false });
    const details = within(article).getByText("Ver relatório completo").closest("details")!;
    expect(details.open).toBe(false);
    await userEvent.click(within(article).getByText("Ver relatório completo"));
    expect(details.open).toBe(true);
    expect(within(details).getByText(PATH)).toBeTruthy();
    expect(within(details).getByRole("heading", { name: "Veredito: REPROVADO" })).toBeTruthy();
    expect(details.textContent).not.toContain("verdict: REPROVADO");
    expect(within(article).queryByRole("button", { name: "review-001.md" })).toBeNull();
  });

  it("CA-08 tells the report is loading", async () => {
    expectOnlyVerdictAnd(await mountReport({ content: null, failed: false }), "status", "Carregando o relatório…");
  });

  it("CA-08 tells the report could not be loaded", async () => {
    expectOnlyVerdictAnd(await mountReport({ content: null, failed: true }), "alert", "Não foi possível carregar este relatório agora.");
  });

  it("CA-08 tells a missing report and an oversized report apart", async () => {
    const missing = await mountReport({ content: { report: { unavailable: "missing", path: PATH }, summary: CONTENT.summary }, failed: false });
    expectOnlyVerdictAnd(missing, "status", `O relatório não está disponível. Ele deveria estar em ${PATH}.`);
  });

  it("CA-08 tells the report passed 1 MB", async () => {
    const tooLarge = await mountReport({ content: { report: { unavailable: "too_large", path: PATH }, summary: CONTENT.summary }, failed: false });
    expectOnlyVerdictAnd(tooLarge, "status", `O relatório passou de 1 MB e não pode ser exibido aqui. Ele está em ${PATH}.`);
  });
});
