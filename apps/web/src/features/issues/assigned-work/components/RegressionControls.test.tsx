import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { REGRESSION_CYCLE_ID, regressionCycleOf } from "@/test/regression";
import { mountRegression, regressionBarRegion, regressionButton, serveRegression } from "@/test/regressionStage";
import { SONNET_HIGH } from "@/test/review";
import { timelineOf } from "@/test/session";
import { taskApi } from "@/test/taskApi";
import { OPUS_MAX, terminalRejection } from "@/test/terminal";
import type { RegressionCycleView } from "../regressionContract";

const api = taskApi.regression;
const CASES: { button: string; cycle: Partial<RegressionCycleView>; question: RegExp; confirm: string }[] = [
  { button: "Aceitar", cycle: { state: "caveats" }, question: /quebras que continuam no código/, confirm: "Aceitar quebras" },
  { button: "Aceitar sem resultado", cycle: { state: "failed", failure: "Sem banco de teste." }, question: /não chegou a um resultado/, confirm: "Aceitar sem resultado" },
  { button: "Aceitar mudanças", cycle: { state: "approved", code: "changed" }, question: /O código mudou depois da Regressão/, confirm: "Aceitar mudanças" },
];
const confirmDialog = (name: RegExp) => screen.getByRole("dialog", { name });

beforeEach(() => {
  api.get.query.mockReset();
  api.request.mutate.mockReset().mockResolvedValue({ ok: true });
  taskApi.session.timeline.query.mockReset().mockResolvedValue(timelineOf());
});

describe("ações da Regressão", () => {
  it.each(CASES)("V-11h: $button pede confirmação própria e só confirmar envia accept", async ({ button, cycle, question, confirm }) => {
    serveRegression(regressionCycleOf({ ...cycle, revision: 7 }));
    mountRegression();
    await userEvent.click(await regressionButton(button));
    await userEvent.click(within(confirmDialog(question)).getByRole("button", { name: "Cancelar" }));
    expect(api.request.mutate).not.toHaveBeenCalled();
    await userEvent.click(await regressionButton(button));
    await userEvent.click(within(confirmDialog(question)).getByRole("button", { name: confirm }));
    expect(api.request.mutate).toHaveBeenCalledTimes(1);
    expect(api.request.mutate).toHaveBeenCalledWith(expect.objectContaining({ cycleId: REGRESSION_CYCLE_ID, revision: 7, action: "accept" }));
  });

  it("V-11i: Corrigir envia uma ação fix", async () => {
    serveRegression(regressionCycleOf({ state: "caveats", revision: 4 }));
    mountRegression();
    await userEvent.click(await regressionButton("Corrigir"));
    expect(api.request.mutate).toHaveBeenCalledTimes(1);
    expect(api.request.mutate).toHaveBeenCalledWith(expect.objectContaining({ revision: 4, action: "fix" }));
  });

  it("V-11i: com a tela desatualizada pede para ver o estado atual e relê a aba", async () => {
    serveRegression(regressionCycleOf({ state: "caveats" }));
    api.request.mutate.mockRejectedValue(terminalRejection("regression_cycle_changed", "x", "CONFLICT"));
    mountRegression();
    const fix = await regressionButton("Corrigir");
    serveRegression(regressionCycleOf({ state: "executing", revision: 2 }));
    await userEvent.click(fix);
    expect((await within(regressionBarRegion()).findByRole("alert")).textContent).toBe("A Regressão mudou. Veja o estado atual.");
    expect(within(regressionBarRegion()).getByText("Corrigindo")).toBeTruthy();
    expect(within(regressionBarRegion()).queryByRole("button", { name: "Corrigir" })).toBeNull();
  });

  it("V-11j: abre, cancela e confirma só pelo teclado, com o foco de volta ao botão", async () => {
    serveRegression(regressionCycleOf({ state: "caveats" }));
    mountRegression();
    const accept = await regressionButton("Aceitar");
    accept.focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(accept));
    await userEvent.keyboard("{Enter}");
    expect(document.activeElement?.textContent).toBe("Aceitar quebras");
    await userEvent.keyboard("{Enter}");
    expect(api.request.mutate).toHaveBeenCalledWith(expect.objectContaining({ action: "accept" }));
    await waitFor(() => expect(document.activeElement).toBe(accept));
  });

  it("tenta de novo com o agente trocado no diálogo", async () => {
    serveRegression(regressionCycleOf({ state: "failed", failure: "x" }), { defaults: { runner: SONNET_HIGH, executor: OPUS_MAX } });
    mountRegression();
    await userEvent.click(await regressionButton("Tentar de novo"));
    const dialog = screen.getByRole("dialog", { name: "Tentar de novo" });
    await userEvent.selectOptions(within(within(dialog).getByRole("group", { name: "Regressão" })).getByLabelText("Modelo"), "opus");
    await userEvent.click(within(dialog).getByRole("button", { name: "Tentar de novo" }));
    expect(api.request.mutate).toHaveBeenCalledWith(expect.objectContaining({ action: "retry", runner: { agent: "claude", model: "opus", effort: "high" }, executor: OPUS_MAX }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Tentar de novo" })).toBeNull());
  });
});
