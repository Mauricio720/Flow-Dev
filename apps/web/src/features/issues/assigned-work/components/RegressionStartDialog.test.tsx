import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { REGRESSION_CYCLE_ID, REGRESSION_SESSION_ID, regressionCycleOf, regressionOf } from "@/test/regression";
import { mountRegression, regressionButton, regressionSessionOf, serveRegression } from "@/test/regressionStage";
import { SONNET_HIGH } from "@/test/review";
import { timelineOf } from "@/test/session";
import { taskApi } from "@/test/taskApi";
import { OPUS_MAX, terminalRejection } from "@/test/terminal";

const api = taskApi.regression;
const SESSIONS_OPEN = Object.assign(new Error("x"), { data: { code: "PRECONDITION_FAILED", reason: "qa_sessions_open", fieldErrors: { count: 2 } } });
const openStartDialog = async () => {
  await userEvent.click(await regressionButton("Iniciar"));
  return screen.getByRole("dialog", { name: "Iniciar a Regressão" });
};
const fieldOf = (dialog: HTMLElement, group: string) => within(within(dialog).getByRole("group", { name: group })).getByLabelText("Modelo") as HTMLSelectElement;

beforeEach(() => {
  api.get.query.mockReset();
  api.start.mutate.mockReset().mockResolvedValue({ cycleId: REGRESSION_CYCLE_ID });
  api.request.mutate.mockReset().mockResolvedValue({ ok: true });
  taskApi.session.timeline.query.mockReset().mockResolvedValue(timelineOf());
});

describe("início da Regressão", () => {
  it("V-11f: pede o início com quem roda e quem corrige escolhidos", async () => {
    serveRegression(null, { defaults: { runner: SONNET_HIGH, executor: OPUS_MAX } });
    mountRegression();
    const dialog = await openStartDialog();
    await userEvent.selectOptions(fieldOf(dialog, "Correção"), "sonnet");
    await userEvent.click(within(dialog).getByRole("button", { name: "Iniciar" }));
    expect(api.start.mutate).toHaveBeenCalledWith(expect.objectContaining({ runner: SONNET_HIGH, executor: { agent: "claude", model: "sonnet", effort: "max" }, confirmOpenSessions: false }));
  });

  it("V-11f: com sessões abertas confirma a quantidade, e cancelar não inicia", async () => {
    serveRegression(null);
    api.start.mutate.mockReset().mockRejectedValueOnce(SESSIONS_OPEN).mockRejectedValueOnce(SESSIONS_OPEN).mockResolvedValue({ cycleId: REGRESSION_CYCLE_ID });
    mountRegression();
    const dialog = await openStartDialog();
    await userEvent.click(within(dialog).getByRole("button", { name: "Iniciar" }));
    const confirm = await within(dialog).findByRole("dialog", { name: /Há 2 sessões abertas neste trabalho\. A Regressão/ });
    await userEvent.click(within(confirm).getByRole("button", { name: "Cancelar" }));
    expect(api.start.mutate).toHaveBeenCalledTimes(1);
    await userEvent.click(within(dialog).getByRole("button", { name: "Iniciar" }));
    await userEvent.click(await within(dialog).findByRole("button", { name: "Iniciar mesmo assim" }));
    expect(api.start.mutate).toHaveBeenLastCalledWith(expect.objectContaining({ confirmOpenSessions: true }));
  });

  it.each([
    ["review_not_approved", "Libera quando a revisão estiver aprovada."],
    ["qa_active", "Há um QA em andamento neste trabalho."],
  ] as const)("V-11g: com o gate %s o botão fica desabilitado com o motivo", async (reason, text) => {
    serveRegression(null, { gate: { open: false, reason } });
    mountRegression();
    const button = (await regressionButton("Iniciar")) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(document.getElementById(button.getAttribute("aria-describedby")!)?.textContent).toBe(text);
  });

  it.each([
    ["regression_cycle_active", "Há uma Regressão em andamento neste trabalho."],
    ["qa_cycle_active", "Há um QA em andamento neste trabalho."],
  ])("V-11g: a recusa %s mostra a mensagem própria e mantém o diálogo", async (reason, text) => {
    serveRegression(null);
    api.start.mutate.mockReset().mockRejectedValue(terminalRejection(reason, "x", "CONFLICT"));
    mountRegression();
    const dialog = await openStartDialog();
    await userEvent.click(within(dialog).getByRole("button", { name: "Iniciar" }));
    expect((await within(dialog).findByRole("alert")).textContent).toBe(text);
  });

  it("roda de novo a partir da aprovada pelo mesmo início", async () => {
    serveRegression(regressionCycleOf({ state: "approved" }));
    mountRegression();
    await userEvent.click(await regressionButton("Rodar de novo"));
    await userEvent.click(within(screen.getByRole("dialog", { name: "Rodar de novo" })).getByRole("button", { name: "Rodar de novo" }));
    expect(api.start.mutate).toHaveBeenCalledWith(expect.objectContaining({ confirmOpenSessions: false }));
    expect(api.request.mutate).not.toHaveBeenCalled();
  });

  it("abre o terminal da sessão nova quando o início é aceito", async () => {
    api.get.query.mockResolvedValueOnce(regressionOf(null)).mockResolvedValue(regressionOf(regressionCycleOf()));
    mountRegression([regressionSessionOf({ id: REGRESSION_SESSION_ID })]);
    const dialog = await openStartDialog();
    await userEvent.click(within(dialog).getByRole("button", { name: "Iniciar" }));
    await waitFor(() => expect(taskApi.session.timeline.query).toHaveBeenCalledWith(expect.objectContaining({ sessionId: REGRESSION_SESSION_ID })));
    expect(screen.queryByRole("dialog", { name: "Iniciar a Regressão" })).toBeNull();
  });

  it("para o ciclo só depois de confirmar", async () => {
    serveRegression(regressionCycleOf({ state: "reviewing", revision: 3 }));
    mountRegression();
    await userEvent.click(await regressionButton("Parar"));
    expect(api.request.mutate).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Parar a Regressão" }));
    expect(api.request.mutate).toHaveBeenCalledWith(expect.objectContaining({ cycleId: REGRESSION_CYCLE_ID, revision: 3, action: "stop" }));
  });
});
