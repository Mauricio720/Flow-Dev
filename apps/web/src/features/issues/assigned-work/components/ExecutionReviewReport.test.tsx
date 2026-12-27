import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { EXPERIENCE_TEXT, openedMode, openedRefs, readyView, serveDocument } from "@/test/documentReading";
import { executionReviewOf, roundOf } from "@/test/executionReview";
import { SESSION_SCOPE } from "@/test/session";
import { ExecutionReviewCard } from "./ExecutionReviewCard";

const SCOPE = { projectId: SESSION_SCOPE.projectId, taskId: SESSION_SCOPE.taskId };
const DECISION = { pending: false, error: null, accept: vi.fn(), guide: vi.fn() };
const HEADLINE = "Revisão da execução · rodada 2 · Aprovada · 4 de 4 critérios cumpridos";

async function openReport(reportVersionId: string | null) {
  vi.mocked(trpc.tasks.artifacts.get.query).mockResolvedValue({ content: "CA-01 cumprido" } as never);
  render(<ExecutionReviewCard scope={SCOPE} view={executionReviewOf({ rounds: [roundOf(1), roundOf(2, { reportVersionId })] })} decision={DECISION} />);
  await userEvent.click(screen.getByRole("button", { name: "Ver relatório" }));
}

describe("relatório da revisão da execução", () => {
  it("CA-16 CA-20 oferece a alternância na rodada, com veredito e contagens nos dois modos", async () => {
    serveDocument(readyView());
    await openReport("versao-2");
    expect((await openedMode()).textContent).toBe("Experiência");
    expect(openedRefs()).toEqual([`work-document report:${SCOPE.taskId}:versao-2`]);
    expect(screen.getByText(EXPERIENCE_TEXT)).toBeTruthy();
    const card = within(screen.getByRole("region", { name: "Revisão da execução" }));
    expect(card.getByText(HEADLINE)).toBeTruthy();
    await userEvent.click(screen.getByRole("tab", { name: "Texto" }));
    expect(card.getByText("CA-01 cumprido")).toBeTruthy();
    expect(card.getByText(HEADLINE)).toBeTruthy();
  });

  it("CA-20 mostra só o texto quando a versão do relatório não foi guardada", async () => {
    await openReport(null);
    expect(await screen.findByText("CA-01 cumprido")).toBeTruthy();
    expect(screen.queryByRole("tab")).toBeNull();
  });
});
