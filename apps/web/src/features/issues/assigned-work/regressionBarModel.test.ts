import { describe, expect, it } from "vitest";
import { regressionCycleOf, regressionOf } from "@/test/regression";
import { regressionBar, type RegressionBarAction } from "./regressionBarModel";
import type { RegressionCycleView, RegressionState } from "./regressionContract";

const bar = (cycle: RegressionCycleView | null, reader = false) => regressionBar({ view: regressionOf(cycle), reader });

describe("barra da Regressão", () => {
  it("V-11b: sem ciclo oferece só Iniciar", () => {
    expect(bar(null).actions).toEqual(["start"]);
  });

  it.each<[RegressionState, RegressionBarAction[]]>([
    ["stopped", ["start"]],
    ["reviewing", ["stop"]],
    ["executing", ["stop"]],
    ["caveats", ["fix", "accept"]],
    ["failed", ["retry", "accept_without_result", "stop"]],
    ["approved", ["rerun"]],
    ["accepted", ["rerun"]],
  ])("V-11b: %s oferece exatamente %j", (state, actions) => {
    expect(bar(regressionCycleOf({ state })).actions).toEqual(actions);
  });

  it.each(["approved", "accepted"] as const)("V-11b: %s com código mudado oferece rodar de novo e aceitar mudanças", (state) => {
    const model = bar(regressionCycleOf({ state, code: "changed" }));
    expect(model.actions).toEqual(["rerun", "accept_changes"]);
    expect(model.detail).toContain("O código mudou depois da Regressão. Rode de novo ou aceite as mudanças.");
  });

  it("V-11c: sem conferir o código mostra o motivo e mantém só Rodar de novo", () => {
    const model = bar(regressionCycleOf({ state: "approved", code: "unknown" }));
    expect(model.actions).toEqual(["rerun"]);
    expect(model.detail).toBe("Não foi possível conferir se o código mudou");
  });

  it("mostra o motivo informado pela sessão que não rodou a suíte", () => {
    expect(bar(regressionCycleOf({ state: "failed", failure: "O banco de teste está fora do ar." })).detail).toBe("O banco de teste está fora do ar.");
  });

  it("mostra quem aceitou e quando", () => {
    const model = bar(regressionCycleOf({ state: "accepted", endedBy: "Ana", endedAt: "2026-12-23T12:00:00.000Z" }));
    expect(model.detail).toMatch(/^Aceita por Ana em 23\/12/);
  });

  it("leitor vê o estado sem nenhuma ação", () => {
    const model = bar(regressionCycleOf({ state: "caveats" }), true);
    expect([model.headline, model.actions]).toEqual(["Aguardando a pessoa operadora", []]);
  });

  it("não oferece ação enquanto o pedido anterior é aplicado", () => {
    expect([bar(regressionCycleOf({ state: "caveats", pending: true })).headline, bar(regressionCycleOf({ state: "caveats", pending: true })).actions]).toEqual(["Aplicando…", []]);
  });
});
