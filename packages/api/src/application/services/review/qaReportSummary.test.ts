import { describe, expect, it } from "vitest";
import { reportSummary } from "./qaReportSummary";

describe("reportSummary", () => {
  it("V-02a extracts both sections without including the next peer heading", () => {
    expect(reportSummary("## Resumo\nVisão geral.\n## O que depende de você\nNada.\n## Scope\nEscopo."))
      .toEqual({ overview: "Visão geral.", operatorActions: "Nada." });
  });

  it("V-02b returns null for a section that is absent", () => {
    expect(reportSummary("## Resumo\nPronto."))
      .toEqual({ overview: "Pronto.", operatorActions: null });
  });

  it("V-02c returns null when both sections are absent", () => {
    expect(reportSummary("# Relatório\nTexto legado."))
      .toEqual({ overview: null, operatorActions: null });
  });

  it("V-02d recognizes heading levels, case, and accents after normalizing the title", () => {
    expect(reportSummary("### resumo\nFeito.\n### O que depende de voce\nNada.\n#### Nota\nDetalhe."))
      .toEqual({ overview: "Feito.", operatorActions: "Nada.\n#### Nota\nDetalhe." });
  });
});
