import { describe, expect, it } from "vitest";
import { readRegressionStage, type RegressionStageReadInput } from "./regressionStageValidation";

const started = new Date("2026-12-23T10:00:00Z");
const reportPath = "work/regressao/2026-12-23-rodada-1.md";
const report = "## Resumo\n## Falhas\n| ID | Teste | Classificação | Evidência |\n|---|---|---|---|\n| F-01 | teste | feature | falha |\n## Correções sugeridas\n### F-01\nCorrigir teste.";
function input(overrides: Partial<RegressionStageReadInput> = {}): RegressionStageReadInput {
  return { role: "regression", folder: "work", stepStartedAt: started, sessionId: "session", edits: [{ sessionId: "session", path: "work/regressao/etapa.md", at: new Date(started.getTime() + 1) }, { sessionId: "session", path: reportPath, at: new Date(started.getTime() + 2) }], modifiedAt: {}, content: `etapa: quebras\nrelatorio: ${reportPath}`, reportContent: report, previousReportPaths: [], ...overrides };
}

describe("readRegressionStage", () => {
  it("V-03g requires a fresh report in the current regression folder", () => {
    expect(readRegressionStage(input({ reportContent: null }))).toMatchObject({ ok: false, reason: expect.any(String) });
    expect(readRegressionStage(input({ edits: [] }))).toMatchObject({ ok: false });
    expect(readRegressionStage(input({ previousReportPaths: [reportPath] }))).toMatchObject({ ok: false });
    expect(readRegressionStage(input({ content: "etapa: quebras\nrelatorio: elsewhere/report.md" }))).toMatchObject({ ok: false });
  });
  it("V-03h returns the blocked reason or its fallback", () => {
    expect(readRegressionStage(input({ content: "etapa: bloqueada\nmotivo: banco indisponível" }))).toMatchObject({ ok: true, stage: "bloqueada", reason: "banco indisponível" });
    expect(readRegressionStage(input({ content: "etapa: bloqueada" }))).toMatchObject({ ok: true, reason: "motivo não informado" });
  });
  it("rejects approved when the report has a feature failure", () => {
    const stage = input({ content: `etapa: aprovada\nrelatorio: ${reportPath}` });
    expect(readRegressionStage(stage)).toMatchObject({ ok: false, reason: expect.stringContaining("não corresponde") });
  });
  it("rejects broken when the report has no feature failure", () => {
    const reportContent = `## Falhas\n| ID | Teste | Classificação | Evidência |\n|---|---|---|---|`;
    const stage = input({ content: `etapa: quebras\nrelatorio: ${reportPath}`, reportContent });
    expect(readRegressionStage(stage)).toMatchObject({ ok: false, reason: expect.stringContaining("não corresponde") });
  });
  it("accepts an execution stage without requiring a report", () => {
    expect(readRegressionStage(input({ role: "execute", content: "etapa: regressao", reportContent: null }))).toMatchObject({ ok: true, stage: "regressao" });
  });
});
