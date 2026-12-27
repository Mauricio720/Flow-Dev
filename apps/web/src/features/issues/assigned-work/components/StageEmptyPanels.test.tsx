import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { planningActionsOf, renderPlanning } from "@/test/planningStage";
import { mount, openSubTab, serve } from "@/test/reviewStage";
import { planningOf, publishedDetail } from "@/test/tasks";

const PERMISSIONS = { canStart: true, canRetry: false, canReplan: false, canSelectRoute: false, canApprove: false, canOpenTerminal: false };
const awaiting = (canStart: boolean) => ({ ...publishedDetail(), planning: planningOf({ status: "awaiting", eligibility: { canStart, reason: canStart ? null : "planning_input_limit" }, permissions: PERMISSIONS }) });

describe("stage panels without content", () => {
  it("tells the operator how to get a decision", () => {
    renderPlanning({ detail: awaiting(true), actions: planningActionsOf() });
    expect(screen.getByText("Ainda não há decisão")).toBeTruthy();
    expect(screen.getByText(/para você revisar e aprovar/)).toBeTruthy();
  });

  it("points to the bar when the analysis cannot be asked", () => {
    renderPlanning({ detail: awaiting(false), actions: planningActionsOf() });
    expect(screen.getByText("O motivo está na barra acima.")).toBeTruthy();
  });

  it("does not ask a reader to act", () => {
    renderPlanning({ detail: awaiting(true), actions: null });
    expect(screen.getByText(/depois que a pessoa operadora pedir a análise/)).toBeTruthy();
  });

  it("says the review has not started", async () => {
    serve(null);
    mount();
    await openSubTab("Andamento");
    expect(await screen.findByText("A revisão ainda não começou")).toBeTruthy();
  });
});
