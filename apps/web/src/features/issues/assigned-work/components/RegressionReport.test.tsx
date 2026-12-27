import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { EXPERIENCE_TEXT, openedRefs, readyView, serveDocument } from "@/test/documentReading";
import { regressionContentOf, regressionCycleOf, regressionRoundViewOf } from "@/test/regression";
import { mountRegression, regressionBarRegion, serveRegression } from "@/test/regressionStage";
import { timelineOf } from "@/test/session";
import { taskApi } from "@/test/taskApi";
import type { RegressionState } from "../regressionContract";

const api = taskApi.regression;
const BROKEN_REPORT = "## Resumo\n\nUma quebra.\n\n## Correções sugeridas\n\n### F-01\n\nCausa: soma errada. Correção sugerida: somar os itens.";
const panel = () => screen.findByRole("region", { name: "Regressão do trabalho" });
const rounds = [regressionRoundViewOf(1), regressionRoundViewOf(2, { verdict: "approved" })];

beforeEach(() => {
  api.get.query.mockReset();
  api.content.query.mockReset().mockResolvedValue(regressionContentOf({ report: BROKEN_REPORT, counts: { feature: 1, base: 2, unstable: 1 } }));
  taskApi.session.timeline.query.mockReset().mockResolvedValue(timelineOf());
});

describe("rodadas e relatório da Regressão", () => {
  it("V-11k: mostra contagem, causa e correção sugerida da rodada com quebra", async () => {
    serveRegression(regressionCycleOf({ state: "caveats", rounds: [regressionRoundViewOf(1)] }));
    mountRegression();
    const region = await panel();
    expect(await within(region).findByText("1 quebra da feature · 2 já falhavam na base · 1 instável")).toBeTruthy();
    expect(within(region).getByText("Causa: soma errada. Correção sugerida: somar os itens.")).toBeTruthy();
    expect(within(region).getByRole("button", { name: /Rodada 1.*Com quebras/ })).toBeTruthy();
  });

  it("V-11k: trocar de rodada mostra o relatório dela", async () => {
    serveRegression(regressionCycleOf({ state: "approved", round: 2, rounds }));
    api.content.query.mockImplementation(async ({ round }) => regressionContentOf({ report: `Texto da rodada ${round}` }));
    mountRegression();
    const region = await panel();
    expect(await within(region).findByText("Texto da rodada 2")).toBeTruthy();
    await userEvent.click(within(region).getByRole("button", { name: /Rodada 1/ }));
    expect(await within(region).findByText("Texto da rodada 1")).toBeTruthy();
    expect(within(region).queryByText("Texto da rodada 2")).toBeNull();
  });

  it("V-11k: com falha mostra o motivo no lugar do resultado", async () => {
    serveRegression(regressionCycleOf({ state: "failed", round: 2, failure: "O banco de teste está fora do ar.", rounds: [regressionRoundViewOf(1)] }));
    mountRegression();
    const region = await panel();
    expect(within(region).getByText("O banco de teste está fora do ar.")).toBeTruthy();
    expect(within(region).queryByRole("article", { name: "Relatório" })).toBeNull();
  });

  it("V-11k: aceita mostra quem aceitou e quando", async () => {
    serveRegression(regressionCycleOf({ state: "accepted", endedBy: "Ana", endedAt: "2026-12-23T12:00:00.000Z", rounds: [regressionRoundViewOf(1)] }));
    mountRegression();
    await panel();
    expect(within(regressionBarRegion()).getByText(/^Aceita por Ana em 23\/12, \d{2}:00$/)).toBeTruthy();
  });

  it.each<[RegressionState, string]>([
    ["reviewing", "Em andamento"],
    ["executing", "Corrigindo"],
    ["caveats", "Aguardando a pessoa operadora"],
    ["failed", "Falhou"],
    ["approved", "Aprovada"],
    ["accepted", "Aceita"],
    ["stopped", "Parada"],
  ])("V-11l: quem só lê vê o estado %s, as rodadas e o relatório sem botões de ação", async (state, label) => {
    serveRegression(regressionCycleOf({ state, rounds: [regressionRoundViewOf(1)] }));
    mountRegression([], true);
    const region = await panel();
    expect(within(regressionBarRegion()).getByText(label)).toBeTruthy();
    expect(within(regressionBarRegion()).queryAllByRole("button")).toEqual([]);
    if (state === "failed") await userEvent.click(within(region).getByRole("button", { name: /Rodada 1/ }));
    expect(await within(region).findByRole("article", { name: "Relatório" })).toBeTruthy();
    expect(within(region).getAllByRole("button").map((button) => button.textContent)).toEqual([expect.stringMatching(/^Rodada 1/)]);
  });

  it("CA-16 CA-20 o relatório da rodada escolhida alterna entre Experiência e Texto, com as contagens sempre visíveis", async () => {
    serveDocument(readyView());
    serveRegression(regressionCycleOf({ state: "approved", round: 2, rounds }));
    mountRegression();
    const region = within(await panel());
    expect(await region.findByText(EXPERIENCE_TEXT)).toBeTruthy();
    expect(region.getByText("1 quebra da feature · 2 já falhavam na base · 1 instável")).toBeTruthy();
    await userEvent.click(region.getByRole("tab", { name: "Texto" }));
    expect(region.getByText("Uma quebra.")).toBeTruthy();
    expect(region.getByText("1 quebra da feature · 2 já falhavam na base · 1 instável")).toBeTruthy();
    await userEvent.click(region.getByRole("button", { name: /Rodada 1/ }));
    expect(await region.findByText(EXPERIENCE_TEXT)).toBeTruthy();
    expect(openedRefs()).toEqual(rounds.toReversed().map(({ reportVersionId }) => expect.stringMatching(new RegExp(`report:.*:${reportVersionId}$`))));
  });
});
