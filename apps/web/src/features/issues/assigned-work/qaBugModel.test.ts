import { describe, expect, it } from "vitest";
import { impactCounts, impactLabel, isOpenStatus, statusLabel } from "./qaBugModel";
import type { QaBugBrief } from "./qaContract";

const bugOf = (impact: string | null): QaBugBrief => ({ id: "BUG-20261209-rodape", title: "Rodapé", impact, status: "open", available: true });

describe("QA bug labels", () => {
  it("V-09e translates the known values ignoring case and spaces", () => {
    expect(impactLabel("Blocks-Completion")).toBe("Impede concluir");
    expect(["Data-Loss", " trust-damage ", "FRICTION", "Cosmetic"].map(impactLabel)).toEqual(["Perda de dados", "Abala a confiança", "Atrito", "Cosmético"]);
    expect(statusLabel(" open ")).toBe("Aberto");
    expect(["Fixed", "verified", "Wont-Fix", "invalid"].map(statusLabel)).toEqual(["Corrigido", "Verificado", "Não será corrigido", "Inválido"]);
  });

  it("V-09e keeps unknown values as written and has no label without a value", () => {
    expect(impactLabel("Urgent")).toBe("Urgent");
    expect(statusLabel("Triaged ")).toBe("Triaged ");
    expect(impactLabel(null)).toBeNull();
    expect(statusLabel(null)).toBeNull();
  });

  it("treats only the open status as open", () => {
    expect([" Open ", "fixed", "reopened", null].map(isOpenStatus)).toEqual([true, false, false, false]);
  });

  it("V-09e counts by impact in severity order, omitting impacts without bugs", () => {
    const bugs = [bugOf("Urgent"), bugOf("Friction"), bugOf(null), bugOf("blocks-completion"), bugOf(" friction ")];
    expect(impactCounts(bugs)).toEqual([{ label: "Impede concluir", count: 1 }, { label: "Atrito", count: 2 }, { label: "Urgent", count: 1 }]);
    expect(impactCounts([])).toEqual([]);
  });
});
