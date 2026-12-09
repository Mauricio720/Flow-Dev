import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { QA_CYCLE_ID, QA_SESSION_ID, qaContentOf, qaCycleOf, qaPlanOf } from "@/test/qa";
import { mountQa, qaBarRegion, qaSessionOf, serveQa } from "@/test/qaStage";
import { taskApi } from "@/test/taskApi";
import { SONNET_HIGH } from "@/test/review";
import { timelineOf } from "@/test/session";
import { OPUS_MAX, terminalRejection } from "@/test/terminal";

const qaApi = taskApi.qa;
const barButton = (name: string) => within(qaBarRegion()).findByRole("button", { name });
const SESSIONS_OPEN = Object.assign(new Error("x"), { data: { code: "PRECONDITION_FAILED", reason: "qa_sessions_open", fieldErrors: { count: 2 } } });

beforeEach(() => {
  qaApi.get.query.mockReset();
  qaApi.start.mutate.mockReset();
  qaApi.request.mutate.mockReset().mockResolvedValue({ ok: true });
  qaApi.content.query.mockReset().mockResolvedValue(qaContentOf("# Relatório da rodada"));
  qaApi.plan.query.mockReset().mockResolvedValue(qaPlanOf());
  taskApi.session.timeline.query.mockReset().mockResolvedValue(timelineOf());
});

describe("QA retry dialog", () => {
  it("V-04c opens the agent fields from Tentar de novo and retries with the chosen values", async () => {
    serveQa(qaCycleOf({ state: "failed", failure: "x", revision: 5, qa: SONNET_HIGH, executor: OPUS_MAX }));
    mountQa();
    await userEvent.click(await barButton("Tentar de novo"));
    const dialog = screen.getByRole("dialog", { name: "Tentar de novo" });
    expect(within(dialog).getByRole("group", { name: "QA" })).toBeTruthy();
    expect(within(dialog).getByRole("group", { name: "Execução" })).toBeTruthy();
    await userEvent.selectOptions(within(within(dialog).getByRole("group", { name: "QA" })).getByLabelText("Modelo"), "Opus");
    await userEvent.click(within(dialog).getByRole("button", { name: "Tentar de novo" }));
    expect(qaApi.request.mutate).toHaveBeenCalledWith(expect.objectContaining({ revision: 5, action: "retry", qa: { agent: "claude", model: "opus", effort: "high" }, executor: OPUS_MAX }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Tentar de novo" })).toBeNull());
  });

  it("V-04c keeps the dialog open with the server message when the retry is refused", async () => {
    serveQa(qaCycleOf({ state: "failed", failure: "x" }));
    qaApi.request.mutate.mockRejectedValue(terminalRejection("qa_cycle_changed", "x", "CONFLICT"));
    mountQa();
    await userEvent.click(await barButton("Tentar de novo"));
    const dialog = screen.getByRole("dialog", { name: "Tentar de novo" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Tentar de novo" }));
    expect((await within(dialog).findByRole("alert")).textContent).toBe("O QA mudou. Veja o estado atual.");
    expect(screen.getByRole("dialog", { name: "Tentar de novo" })).toBe(dialog);
  });
});

describe("QA start dialog", () => {
  it("V-06f opens the form from Iniciar QA and asks the open sessions confirmation inside the dialog", async () => {
    serveQa(null);
    qaApi.start.mutate.mockRejectedValueOnce(SESSIONS_OPEN).mockResolvedValue({ cycleId: QA_CYCLE_ID });
    mountQa();
    await userEvent.click(await barButton("Iniciar QA"));
    const dialog = screen.getByRole("dialog", { name: "Iniciar QA" });
    expect(within(dialog).getByRole("group", { name: "QA" })).toBeTruthy();
    await userEvent.click(within(dialog).getByRole("button", { name: "Iniciar QA" }));
    const confirm = await within(dialog).findByRole("dialog", { name: /Há 2 sessões abertas/ });
    await userEvent.click(within(confirm).getByRole("button", { name: "Iniciar mesmo assim" }));
    expect(qaApi.start.mutate).toHaveBeenLastCalledWith(expect.objectContaining({ confirmOpenSessions: true }));
  });

  it("V-06g keeps the dialog open with the values and the message when the start is refused", async () => {
    serveQa(null);
    qaApi.start.mutate.mockRejectedValue(terminalRejection("qa_cycle_active", "x", "CONFLICT"));
    mountQa();
    await userEvent.click(await barButton("Iniciar QA"));
    const dialog = screen.getByRole("dialog", { name: "Iniciar QA" });
    await userEvent.selectOptions(within(within(dialog).getByRole("group", { name: "QA" })).getByLabelText("Modelo"), "sonnet");
    await userEvent.click(within(dialog).getByRole("button", { name: "Iniciar QA" }));
    expect((await within(dialog).findByRole("alert")).textContent).toBe("Há um QA em andamento neste trabalho.");
    expect((within(within(dialog).getByRole("group", { name: "QA" })).getByLabelText("Modelo") as HTMLSelectElement).value).toBe("sonnet");
  });

  it("V-06g closes the dialog and opens the terminal of the new session when the start is accepted", async () => {
    const sessions = [qaSessionOf({ id: QA_SESSION_ID })];
    qaApi.get.query.mockResolvedValueOnce({ gate: { open: true, reason: null }, defaults: { qa: OPUS_MAX, executor: OPUS_MAX }, cycle: null }).mockResolvedValue({ gate: { open: false, reason: "qa_active" }, defaults: { qa: OPUS_MAX, executor: OPUS_MAX }, cycle: qaCycleOf() });
    qaApi.start.mutate.mockResolvedValue({ cycleId: QA_CYCLE_ID });
    mountQa(sessions);
    await userEvent.click(await barButton("Iniciar QA"));
    await userEvent.click(within(screen.getByRole("dialog", { name: "Iniciar QA" })).getByRole("button", { name: "Iniciar QA" }));
    await waitFor(() => expect(taskApi.session.timeline.query).toHaveBeenCalledWith(expect.objectContaining({ sessionId: QA_SESSION_ID })));
    expect(screen.queryByRole("dialog", { name: "Iniciar QA" })).toBeNull();
    await act(async () => undefined);
  });

  it("V-06g returns the focus to Iniciar QA when the dialog closes with Esc", async () => {
    serveQa(null);
    mountQa();
    await userEvent.click(await barButton("Iniciar QA"));
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Iniciar QA" })).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(within(qaBarRegion()).getByRole("button", { name: "Iniciar QA" })));
  });
});
