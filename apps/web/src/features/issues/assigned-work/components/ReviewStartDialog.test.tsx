import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { sessionOf } from "@/test/execution";
import { REVIEW_SESSION_ID, cycleOf, reviewOf } from "@/test/review";
import { mount, serve, stageBarRegion } from "@/test/reviewStage";
import { timelineOf } from "@/test/session";
import { taskApi } from "@/test/taskApi";
import { OPUS_MAX, terminalRejection } from "@/test/terminal";

const reviewApi = taskApi.review;
const START = { name: "Iniciar revisão" };
const PARTIAL_CONFIRM = "Faltam 2 de 7 tarefas. A revisão sai marcada como parcial e vale só para o que já foi feito. Revisar mesmo assim?";

const startDialog = () => screen.getByRole("dialog", { name: "Iniciar revisão" });
const openStart = async () => {
  await userEvent.click(await within(stageBarRegion()).findByRole("button", START));
  return startDialog();
};

beforeEach(() => {
  reviewApi.get.query.mockReset();
  reviewApi.start.mutate.mockReset();
  taskApi.session.timeline.query.mockReset().mockResolvedValue(timelineOf());
});

describe("Review start dialog", () => {
  it("V-06b opens the dialog with reviewer, fixes and the missing tasks warning, and confirms the partial review inside it", async () => {
    reviewApi.get.query.mockResolvedValue(reviewOf(null, { tasks: { total: 7, completed: 5 } }));
    reviewApi.start.mutate.mockResolvedValue(cycleOf({ partial: true }));
    mount([]);
    const dialog = await openStart();
    expect(within(dialog).getByRole("group", { name: "Revisão" })).toBeTruthy();
    expect(within(dialog).getByRole("group", { name: "Correções" })).toBeTruthy();
    expect(within(dialog).getByText("Faltam 2 de 7 tarefas")).toBeTruthy();
    await userEvent.click(within(dialog).getByRole("button", { name: "Revisar mesmo assim" }));
    expect(within(dialog).getByRole("dialog", { name: PARTIAL_CONFIRM })).toBeTruthy();
    await userEvent.click(within(within(dialog).getByRole("dialog", { name: PARTIAL_CONFIRM })).getByRole("button", { name: "Revisar mesmo assim" }));
    expect(reviewApi.start.mutate).toHaveBeenCalledWith(expect.objectContaining({ partial: true }));
  });

  it("V-06c keeps the dialog open with the chosen values and the server message when the start is refused", async () => {
    serve(null);
    reviewApi.start.mutate.mockRejectedValue(terminalRejection("review_cycle_active", "x", "CONFLICT"));
    mount([]);
    const dialog = await openStart();
    await userEvent.selectOptions(within(within(dialog).getByRole("group", { name: "Revisão" })).getByLabelText("Modelo"), "sonnet");
    await userEvent.click(within(dialog).getByRole("button", START));
    expect((await within(dialog).findByRole("alert")).textContent).toBe("Já existe uma revisão em andamento neste trabalho.");
    expect(startDialog()).toBe(dialog);
    expect((within(within(dialog).getByRole("group", { name: "Revisão" })).getByLabelText("Modelo") as HTMLSelectElement).value).toBe("sonnet");
  });

  it("V-06d closes with Esc without calling the client and returns the focus to Iniciar revisão in the bar", async () => {
    serve(null);
    mount([]);
    await openStart();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Iniciar revisão" })).toBeNull();
    expect(reviewApi.start.mutate).not.toHaveBeenCalled();
    await waitFor(() => expect(document.activeElement).toBe(within(stageBarRegion()).getByRole("button", START)));
  });

  it("V-06d closes with Cancelar without calling the client and returns the focus to Iniciar revisão", async () => {
    serve(null);
    mount([]);
    const dialog = await openStart();
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("dialog", { name: "Iniciar revisão" })).toBeNull();
    expect(reviewApi.start.mutate).not.toHaveBeenCalled();
    await waitFor(() => expect(document.activeElement).toBe(within(stageBarRegion()).getByRole("button", START)));
  });

  it("V-06e closes the form dialog and opens the terminal of the new session when the start is accepted", async () => {
    const sessions = [sessionOf({ id: REVIEW_SESSION_ID, runtime: "flow_dev" })];
    reviewApi.get.query.mockResolvedValueOnce(reviewOf(null)).mockResolvedValue(reviewOf(cycleOf({ state: "reviewing" })));
    reviewApi.start.mutate.mockResolvedValue(cycleOf({ state: "reviewing" }));
    mount(sessions);
    const dialog = await openStart();
    await userEvent.click(within(dialog).getByRole("button", START));
    await waitFor(() => expect(taskApi.session.timeline.query).toHaveBeenCalledWith(expect.objectContaining({ sessionId: REVIEW_SESSION_ID })));
    expect(screen.queryByRole("dialog", { name: "Iniciar revisão" })).toBeNull();
    expect(reviewApi.start.mutate).toHaveBeenCalledWith(expect.objectContaining({ reviewer: OPUS_MAX, partial: false }));
    await act(async () => undefined);
  });
});
