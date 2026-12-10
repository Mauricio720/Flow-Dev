import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { mount, serve } from "@/test/reviewStage";
import { EXECUTE_SESSION_ID, cycleOf, roundOf, SONNET_HIGH } from "@/test/review";
import { timelineOf } from "@/test/session";
import { taskApi } from "@/test/taskApi";
import { OPUS_MAX } from "@/test/terminal";

const reviewApi = taskApi.review;
const FAILURE = "Limite de uso atingido. Libera às 20:30.";
const FAILED_BATCH = { position: 1, number: 2, label: "backend", complexity: "high", findings: "Endpoint", choice: OPUS_MAX, state: "failed" as const, sessionId: EXECUTE_SESSION_ID };

beforeEach(() => {
  reviewApi.get.query.mockReset();
  reviewApi.request.mutate.mockReset().mockResolvedValue(cycleOf() as never);
  taskApi.session.timeline.query.mockReset().mockResolvedValue(timelineOf());
});

describe("ReviewActions retry choice", () => {
  it("retries the failed review step with the changed model", async () => {
    serve(cycleOf({ state: "failed", failure: FAILURE, revision: 4, reviewer: OPUS_MAX }));
    mount([]);
    const reviewer = await screen.findByRole("group", { name: "Revisão" });
    await userEvent.selectOptions(within(reviewer).getByLabelText("Modelo"), "Sonnet");
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(reviewApi.request.mutate).toHaveBeenCalledWith(expect.objectContaining({ revision: 4, action: "retry", choice: { agent: "claude", model: "sonnet", effort: "max" } }));
  });

  it("offers the failed batch choice when the fix step failed", async () => {
    const step = { role: "execute" as const, sessionId: EXECUTE_SESSION_ID, sessionStatus: "interrupted" as const, batch: null };
    serve(cycleOf({ state: "failed", failure: FAILURE, step, fixes: { default: SONNET_HIGH, byType: [] }, rounds: [roundOf(1, { batches: [FAILED_BATCH] })] }));
    mount([]);
    await screen.findByRole("group", { name: "Correção · Lote 2 · backend" });
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(reviewApi.request.mutate).toHaveBeenCalledWith(expect.objectContaining({ action: "retry", choice: OPUS_MAX }));
  });

  it("does not send a choice when ending a failed cycle", async () => {
    serve(cycleOf({ state: "failed", failure: FAILURE }));
    mount([]);
    await userEvent.click(await screen.findByRole("button", { name: "Encerrar revisão" }));
    expect(reviewApi.request.mutate.mock.calls[0]![0]).not.toHaveProperty("choice");
  });
});
