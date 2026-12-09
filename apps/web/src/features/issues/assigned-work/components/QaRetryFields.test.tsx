import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { qaContentOf, qaCycleOf, qaPlanOf } from "@/test/qa";
import { taskApi } from "@/test/taskApi";
import { OPUS_MAX } from "@/test/terminal";
import { SONNET_HIGH } from "@/test/review";
import { mountQa, serveQa } from "@/test/qaStage";

const qaApi = taskApi.qa;

beforeEach(() => {
  qaApi.get.query.mockReset();
  qaApi.request.mutate.mockReset().mockResolvedValue({ ok: true });
  qaApi.content.query.mockReset().mockResolvedValue(qaContentOf("# Relatório"));
  qaApi.plan.query.mockReset().mockResolvedValue(qaPlanOf());
  taskApi.session.timeline.query.mockReset().mockResolvedValue({ events: [], nextCursor: null } as never);
});

describe("QaActions retry choices", () => {
  it("offers QA and Execução on a failed cycle and retries with the changed model", async () => {
    serveQa(qaCycleOf({ state: "failed", failure: "x", revision: 3, qa: SONNET_HIGH, executor: OPUS_MAX }));
    mountQa();
    await userEvent.click(await screen.findByRole("button", { name: "Tentar de novo" }));
    const dialog = screen.getByRole("dialog");
    const executor = within(dialog).getByRole("group", { name: "Execução" });
    await userEvent.selectOptions(within(executor).getByLabelText("Modelo"), "Sonnet");
    await userEvent.click(within(dialog).getByRole("button", { name: "Tentar de novo" }));
    expect(qaApi.request.mutate).toHaveBeenCalledWith(expect.objectContaining({ revision: 3, action: "retry", qa: SONNET_HIGH, executor: { agent: "claude", model: "sonnet", effort: "max" } }));
  });

  it("does not send choices when ending a failed cycle", async () => {
    serveQa(qaCycleOf({ state: "failed", failure: "x" }));
    mountQa();
    await userEvent.click(await screen.findByRole("button", { name: "Encerrar QA" }));
    expect(qaApi.request.mutate.mock.calls[0]![0]).not.toHaveProperty("executor");
  });

  it("hides the choices while the cycle is running", async () => {
    serveQa(qaCycleOf());
    mountQa();
    await screen.findByRole("button", { name: "Parar QA" });
    expect(screen.queryByRole("group")).toBeNull();
  });
});
