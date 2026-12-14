import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { mount, openSubTab, serve, stageBarRegion } from "@/test/reviewStage";
import { CYCLE_ID, cycleOf, roundOf } from "@/test/review";
import { timelineOf } from "@/test/session";
import { taskApi } from "@/test/taskApi";
import { terminalRejection } from "@/test/terminal";

const reviewApi = taskApi.review;
const STOP_CONFIRM = "As duas sessões do ciclo serão encerradas. O que elas já mudaram no checkout continua lá. Parar a revisão?";

beforeEach(() => {
  reviewApi.get.query.mockReset();
  reviewApi.request.mutate.mockReset();
  taskApi.session.timeline.query.mockReset().mockResolvedValue(timelineOf());
});

describe("Review bar stop confirmation", () => {
  it("V-03e opens the current confirmation from the bar and sends nothing when the operator cancels", async () => {
    serve(cycleOf({ state: "executing", revision: 4 }));
    mount([]);
    await userEvent.click(await within(stageBarRegion()).findByRole("button", { name: "Parar revisão" }));
    const dialog = screen.getByRole("dialog", { name: STOP_CONFIRM });
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("dialog", { name: STOP_CONFIRM })).toBeNull();
    expect(reviewApi.request.mutate).not.toHaveBeenCalled();
  });

  it("V-03e sends the stop once, with the revision on screen, after the confirmation", async () => {
    serve(cycleOf({ state: "reviewing", revision: 4 }));
    reviewApi.request.mutate.mockResolvedValue(cycleOf({ pendingAction: "stop" }));
    mount([]);
    await userEvent.click(await within(stageBarRegion()).findByRole("button", { name: "Parar revisão" }));
    await userEvent.click(within(screen.getByRole("dialog", { name: STOP_CONFIRM })).getByRole("button", { name: "Parar a revisão" }));
    await waitFor(() => expect(reviewApi.request.mutate).toHaveBeenCalledTimes(1));
    expect(reviewApi.request.mutate).toHaveBeenCalledWith(expect.objectContaining({ cycleId: CYCLE_ID, revision: 4, action: "stop" }));
  });
});

describe("Review bar failures and rounds", () => {
  it("V-03f shows the refusal of Aceitar ressalvas inside the bar as an alert", async () => {
    serve(cycleOf({ state: "caveats", round: 2 }));
    reviewApi.request.mutate.mockRejectedValue(terminalRejection("review_cycle_changed", "A revisão mudou. Veja o estado atual.", "CONFLICT"));
    mount([]);
    await userEvent.click(await within(stageBarRegion()).findByRole("button", { name: "Aceitar ressalvas" }));
    const alert = await within(stageBarRegion()).findByRole("alert");
    expect(alert.textContent).toBe("A revisão mudou. Veja o estado atual.");
    expect(reviewApi.request.mutate).toHaveBeenCalledWith(expect.objectContaining({ action: "accept" }));
  });

  it("V-03g offers the caveats actions in the bar and lists both rounds with their reports in Rodadas", async () => {
    serve(cycleOf({ state: "caveats", round: 2, rounds: [roundOf(1), roundOf(2, { verdict: "caveats" })] }));
    mount([]);
    const bar = stageBarRegion();
    expect(await within(bar).findByRole("button", { name: "Aceitar ressalvas" })).toBeTruthy();
    expect(within(bar).getByRole("button", { name: "Pedir correção" })).toBeTruthy();
    await openSubTab("Rodadas");
    const items = within(screen.getByRole("list", { name: "Rodadas" })).getAllByRole("listitem").map((item) => item.textContent);
    expect(items).toEqual(["Rodada 2Aprovada com ressalvas", "Rodada 1Reprovada"]);
    expect(within(screen.getByRole("article", { name: "Rodada da revisão" })).getByRole("heading", { name: "Aprovada com ressalvas" })).toBeTruthy();
  });
});
