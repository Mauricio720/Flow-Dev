import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { mount, openSubTab, serve } from "@/test/reviewStage";
import { CYCLE_ID, cycleOf, findingOf, reviewContentOf, roundOf } from "@/test/review";
import { timelineOf } from "@/test/session";
import { taskApi } from "@/test/taskApi";

const reviewApi = taskApi.review;
const ROUNDS = [roundOf(3, { verdict: null }), roundOf(2, { verdict: "caveats", at: "2026-11-25T11:00:00.000Z" }), roundOf(1)];

beforeEach(() => {
  reviewApi.get.query.mockReset();
  reviewApi.content.query.mockReset().mockImplementation(async ({ round }: { round: number }) => reviewContentOf({ findings: [findingOf(`M-${round}`, "minor")] }));
  taskApi.session.timeline.query.mockReset().mockResolvedValue(timelineOf());
});

const roundButton = (name: RegExp) => within(screen.getByRole("list", { name: "Rodadas" })).getByRole("button", { name });

describe("Review round list", () => {
  it("CA-01 lists from the latest, opens the latest round with a report and marks it", async () => {
    serve(cycleOf({ state: "reviewing", round: 3, rounds: ROUNDS }));
    mount([]);
    await openSubTab("Rodadas");
    const items = within(screen.getByRole("list", { name: "Rodadas" })).getAllByRole("listitem");
    expect(items.map((item) => item.textContent?.replace(/\d{2}\/\d{2}.*$/, ""))).toEqual(["Rodada 3Em andamento", "Rodada 2Aprovada com ressalvas", "Rodada 1Reprovada"]);
    expect(within(items[0]!).queryByRole("button")).toBeNull();
    expect(roundButton(/^Rodada 2/).getAttribute("aria-current")).toBe("true");
    expect(within(items[1]!).getByRole("time").getAttribute("dateTime")).toBe("2026-11-25T11:00:00.000Z");
    expect(await screen.findByText("Achado M-2")).toBeTruthy();
    expect(reviewApi.content.query).toHaveBeenCalledWith(expect.objectContaining({ cycleId: CYCLE_ID, round: 2 }));
  });

  it("CA-01 swaps the open round when another one is chosen", async () => {
    serve(cycleOf({ state: "reviewing", round: 3, rounds: ROUNDS }));
    mount([]);
    await openSubTab("Rodadas");
    await userEvent.click(roundButton(/^Rodada 1/));
    await waitFor(() => expect(screen.getByText("Achado M-1")).toBeTruthy());
    expect(roundButton(/^Rodada 1/).getAttribute("aria-current")).toBe("true");
    expect(roundButton(/^Rodada 2/).getAttribute("aria-current")).toBeNull();
    expect(screen.queryByText("Achado M-2")).toBeNull();
  });

  it("CA-01 no longer offers the report file name nor the generic viewer", async () => {
    serve(cycleOf({ state: "approved", rounds: [roundOf(1, { verdict: "approved" })] }));
    taskApi.artifacts.get.query.mockReset();
    mount([]);
    await openSubTab("Rodadas");
    expect(await screen.findByText("Achado M-1")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "review-001.md" })).toBeNull();
    expect(taskApi.artifacts.get.query).not.toHaveBeenCalled();
  });
});
