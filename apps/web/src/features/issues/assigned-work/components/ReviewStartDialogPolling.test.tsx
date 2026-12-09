import { act, fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cycleOf, reviewOf } from "@/test/review";
import { mount, POLL_MS, serve, stageBarRegion } from "@/test/reviewStage";
import { taskApi } from "@/test/taskApi";
import { terminalRejection } from "@/test/terminal";

const reviewApi = taskApi.review;
const START = { name: "Iniciar revisão" };
const settle = () => act(async () => undefined);
const startDialog = () => screen.getByRole("dialog", START);
const reviewerModel = () => within(within(startDialog()).getByRole("group", { name: "Revisão" })).getByLabelText("Modelo") as HTMLSelectElement;

beforeEach(() => {
  reviewApi.get.query.mockReset();
  reviewApi.start.mutate.mockReset().mockRejectedValue(terminalRejection("review_cycle_active", "x", "CONFLICT"));
});

describe("Review start dialog while polling", () => {
  it("B-03 stays open with the chosen values when another tab starts the review, and shows the refusal on submit", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    serve(null);
    mount([]);
    await settle();
    fireEvent.click(within(stageBarRegion()).getByRole("button", START));
    const dialog = startDialog();
    fireEvent.change(reviewerModel(), { target: { value: "sonnet" } });
    reviewApi.get.query.mockResolvedValue(reviewOf(cycleOf({ state: "reviewing" })));
    await act(async () => { await vi.advanceTimersByTimeAsync(POLL_MS); });
    expect(within(stageBarRegion()).getByRole("button", { name: "Parar revisão" })).toBeTruthy();
    expect(startDialog()).toBe(dialog);
    expect(reviewerModel().value).toBe("sonnet");
    fireEvent.click(within(dialog).getByRole("button", START));
    await settle();
    expect(within(dialog).getByRole("alert").textContent).toBe("Já existe uma revisão em andamento neste trabalho.");
  });
});
