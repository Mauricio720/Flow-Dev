import { describe, expect, it } from "vitest";
import { regressionCycleOf } from "@/test/regression";
import type { RegressionState } from "./regressionContract";
import { regressionCountsText } from "./regressionCopy";
import { regressionStateLabel, regressionTabState } from "./regressionModel";
import type { StageTabState } from "./stageTabs";

describe("modelo da Regressão", () => {
  it.each([
    [{ feature: 1, base: 2, unstable: 1 }, "1 quebra da feature · 2 já falhavam na base · 1 instável"],
    [{ feature: 0, base: 2, unstable: 0 }, "0 quebras da feature · 2 já falhavam na base · 0 instáveis"],
    [{ feature: 2, base: 0, unstable: 3 }, "2 quebras da feature · 0 já falhavam na base · 3 instáveis"],
    [{ feature: 0, base: 0, unstable: 0 }, "0 quebras da feature · 0 já falhavam na base · 0 instáveis"],
    [{ feature: 1, base: 1, unstable: 1 }, "1 quebra da feature · 1 já falhava na base · 1 instável"],
  ])("V-11a: escreve a contagem %o no singular e no plural certos", (counts, text) => {
    expect(regressionCountsText(counts)).toBe(text);
  });

  it.each<[RegressionState, string, StageTabState]>([
    ["reviewing", "Em andamento", "current"],
    ["executing", "Corrigindo", "current"],
    ["caveats", "Aguardando você", "yours"],
    ["failed", "Falhou", "failed"],
    ["approved", "Aprovada", "done"],
    ["accepted", "Aceita", "done"],
    ["stopped", "Parada", "pending"],
  ])("V-11c: %s aparece como %s", (state, label, tabState) => {
    const cycle = regressionCycleOf({ state });
    expect([regressionStateLabel(cycle), regressionTabState(cycle)]).toEqual([label, tabState]);
  });

  it("V-11c: sem ciclo fica Não iniciada e pendente", () => {
    expect([regressionStateLabel(null), regressionTabState(null)]).toEqual(["Não iniciada", "pending"]);
  });

  it.each(["changed", "unknown"] as const)("V-11c: aprovada com código %s volta a esperar a operadora", (code) => {
    expect(regressionTabState(regressionCycleOf({ state: "approved", code }))).toBe("yours");
  });
});
