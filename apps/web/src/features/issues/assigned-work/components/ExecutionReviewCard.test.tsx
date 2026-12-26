import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { DECIDED_AT, REPORT_ARTIFACT_ID, blockedReview, executionReviewOf, roundOf } from "@/test/executionReview";
import { SESSION_SCOPE } from "@/test/session";
import type { ExecutionReviewData } from "../executionReviewContract";
import { ExecutionReviewCard } from "./ExecutionReviewCard";

const artifactGet = vi.mocked(trpc.tasks.artifacts.get.query);
const SCOPE = { projectId: SESSION_SCOPE.projectId, taskId: SESSION_SCOPE.taskId };
const idle = { pending: false, error: null, accept: vi.fn(), guide: vi.fn() };

function show(view: ExecutionReviewData) {
  render(<ExecutionReviewCard scope={SCOPE} view={view} decision={idle} />);
  return screen.getByRole("region", { name: "Revisão da execução" });
}

describe("ExecutionReviewCard", () => {
  it.each([["blocked", blockedReview()], ["approved", executionReviewOf()], ["reviewing", executionReviewOf({ state: "reviewing", rounds: [] })]])("announces the %s status change politely without moving focus", (_name, view) => {
    const card = show(view);
    const heading = within(card).getByRole("heading");
    expect(heading.getAttribute("aria-live")).toBe("polite");
    expect(heading.getAttribute("aria-atomic")).toBe("true");
  });

  it("V-13c shows the approved round with the fulfilled criteria and the report content", async () => {
    artifactGet.mockResolvedValue({ content: "# Relatório da revisão\n\nCA-01 cumprido" } as never);
    const card = show(executionReviewOf());
    expect(within(card).getByRole("heading").textContent).toBe("Revisão da execução · rodada 1 · Aprovada · 4 de 4 critérios cumpridos");
    await userEvent.click(within(card).getByRole("button", { name: "Ver relatório" }));
    expect(await within(card).findByText("CA-01 cumprido")).toBeTruthy();
    expect(artifactGet).toHaveBeenCalledWith({ ...SCOPE, artifactId: REPORT_ARTIFACT_ID, version: 1 });
    await userEvent.click(within(card).getByRole("button", { name: "Ocultar relatório" }));
    expect(within(card).queryByText("CA-01 cumprido")).toBeNull();
  });

  it("V-13c shows a pending round as being corrected", () => {
    const card = show(executionReviewOf({ state: "fixing", rounds: [roundOf(1, { verdict: "pending", fulfilled: 3, pending: 1 })] }));
    expect(within(card).getByRole("heading").textContent).toBe("Revisão da execução · rodada 1 · Pendente · Corrigindo");
  });

  it("V-13c shows the blocked round with the reason of each criterion and both actions", () => {
    const card = show(blockedReview());
    expect(within(card).getByRole("heading").textContent).toBe("Revisão da execução · rodada 2 · Bloqueada");
    const reasons = within(card).getByRole("list", { name: "Motivos do bloqueio" });
    expect(reasons.textContent).toContain("CA-04");
    expect(reasons.textContent).toContain("o ambiente não tem a variável SMTP_HOST");
    expect(within(card).getByRole("button", { name: "Aceitar pendências" })).toBeTruthy();
    expect(within(card).getByRole("button", { name: "Orientar correção" })).toBeTruthy();
  });

  it("V-13c shows who accepted the pendencies and when, without actions", () => {
    const card = show(executionReviewOf({ state: "accepted", rounds: [roundOf(2, { verdict: "blocked", fulfilled: 3, blocked: 1 })], decision: { kind: "accepted", by: "Ana", at: DECIDED_AT } }));
    expect(within(card).getByRole("status").textContent).toBe("Pendências aceitas por Ana em 16/12 14:05");
    expect(within(card).queryByRole("button", { name: "Aceitar pendências" })).toBeNull();
  });

  it("shows the reviewing and implementing states before any report", () => {
    const reviewing = show(executionReviewOf({ state: "reviewing", rounds: [] }));
    expect(within(reviewing).getByRole("heading").textContent).toBe("Revisão da execução · rodada 1 · Revisando");
    expect(within(reviewing).queryByRole("button", { name: "Ver relatório" })).toBeNull();
  });

  it("tells when the report cannot be loaded", async () => {
    artifactGet.mockRejectedValue(new Error("falha"));
    const card = show(executionReviewOf());
    await userEvent.click(within(card).getByRole("button", { name: "Ver relatório" }));
    expect((await within(card).findByRole("alert")).textContent).toContain("Não foi possível carregar o relatório");
  });

  it("V-12p tells the round limit with the actions to accept or guide", () => {
    const card = show({ ...blockedReview(), roundLimit: 3 });
    expect(within(card).getByText("Limite de 3 rodadas atingido")).toBeTruthy();
    expect(within(card).getByRole("button", { name: "Aceitar pendências" })).toBeTruthy();
    expect(within(card).getByRole("button", { name: "Orientar correção" })).toBeTruthy();
  });

  it("V-12p keeps the text and reasons of an ordinary block", () => {
    const card = show(blockedReview());
    expect(within(card).queryByText(/Limite de/)).toBeNull();
    expect(within(card).getByRole("list", { name: "Motivos do bloqueio" }).textContent).toBe("CA-04 o ambiente não tem a variável SMTP_HOST");
  });
});
