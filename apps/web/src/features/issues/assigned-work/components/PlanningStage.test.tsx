import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { planningActionsOf as actions, renderPlanning } from "@/test/planningStage";
import { decisionOf, planningOf, publishedDetail, reviewDetail } from "@/test/tasks";
import { PlanningTimeline } from "./PlanningTimeline";

const button = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
const PERMISSIONS = { canStart: true, canRetry: false, canReplan: false, canSelectRoute: false, canApprove: false, canOpenTerminal: false };

describe("PlanningStage bar and panels", () => {
  it("UT-064 gives readers attribution and no enabled mutation controls", () => {
    renderPlanning({ detail: { ...reviewDetail(), permissions: { canEdit: false } }, actions: null });
    expect(screen.getByText(/Somente leitura/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Aprovar planejamento" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Alterar rota" })).toBeNull();
  });

  it("UT-065 asks for a refresh on an unknown lifecycle value", () => {
    renderPlanning({ detail: reviewDetail({ status: "implementing" as never }), actions: actions() });
    expect(screen.getByRole("alert").textContent).toContain("não é reconhecido");
    expect(button("Atualizar")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Aprovar planejamento" })).toBeNull();
  });

  it("UT-050 disables approval while the route choice is dirty", () => {
    renderPlanning({ detail: reviewDetail(), actions: actions({ dirty: true }) });
    expect(button("Aprovar planejamento").disabled).toBe(true);
    expect(button("Alterar rota").disabled).toBe(false);
  });

  it("enables approval for a clean saved review", () => {
    renderPlanning({ detail: reviewDetail(), actions: actions() });
    expect(button("Aprovar planejamento").disabled).toBe(false);
  });

  it("explains the awaiting state and offers the specified action in the bar", () => {
    const detail = { ...publishedDetail(), planning: planningOf({ status: "awaiting", eligibility: { canStart: true, reason: null }, permissions: PERMISSIONS }) };
    renderPlanning({ detail, actions: actions() });
    expect(button("Analisar próxima etapa").disabled).toBe(false);
    expect(screen.getByText(/recomendar a próxima etapa/)).toBeTruthy();
  });

  it("shows why an ineligible task cannot be analyzed and offers no action", () => {
    const detail = { ...publishedDetail(), planning: planningOf({ status: "awaiting", eligibility: { canStart: false, reason: "planning_input_limit" } }) };
    renderPlanning({ detail, actions: actions() });
    expect(screen.getByText(/passa do limite que o planejamento aceita/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Analisar próxima etapa" })).toBeNull();
  });

  it("offers a confirmed new planning once the approved route stopped", async () => {
    const replan = vi.fn();
    const permissions = { ...PERMISSIONS, canStart: false, canReplan: true };
    const detail = { ...publishedDetail(), planning: planningOf({ status: "approved", decision: decisionOf({ status: "approved", selectedRoute: "direct_execution" }), replannable: true, permissions }) };
    renderPlanning({ detail, actions: actions({ replan }) });
    await userEvent.click(button("Refazer planejamento"));
    expect(replan).not.toHaveBeenCalled();
    await userEvent.click(button("Confirmar novo planejamento"));
    expect(replan).toHaveBeenCalledOnce();
  });

  it("UT-066 marks only planning as failed while the Issue stays published", () => {
    const operation = { id: "o", state: "failed", createdAt: "2026-10-05T12:00:00.000Z", reason: "planning_timeout", retryAt: null };
    const failed = { ...publishedDetail(), planning: planningOf({ status: "failed", operation } as never) };
    render(<PlanningTimeline detail={failed} />);
    const items = screen.getAllByRole("listitem").map((item) => item.textContent ?? "");
    expect(items.find((text) => text.includes("Issue publicada"))).toContain("Concluído");
    expect(items.find((text) => text.includes("Análise falhou"))).toContain("Falhou");
    expect(items.filter((text) => text.includes("Falhou"))).toHaveLength(1);
  });

  it("UT-067 renders one produced-recommendation milestone for the same snapshot", () => {
    const detail = reviewDetail();
    const { rerender } = render(<PlanningTimeline detail={detail} />);
    rerender(<PlanningTimeline detail={structuredClone(detail)} />);
    expect(screen.getAllByText("Recomendação produzida")).toHaveLength(1);
    expect(screen.queryByText(/%|implementação|PR\b/)).toBeNull();
  });
});
