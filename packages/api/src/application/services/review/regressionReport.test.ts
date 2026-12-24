import { describe, expect, it } from "vitest";
import { readRegressionReport } from "./regressionReport";

const header = "| ID | Teste | Classificação | Evidência |\n|---|---|---|---|";
const row = (id: string, kind: string) => `| ${id} | src/a.test.ts › soma | ${kind} | evidência |`;
const report = (stage: string, rows: string[], fixes: string[] = []) => `etapa: ${stage}\n\n## Falhas\n${header}\n${rows.join("\n")}\n\n## Correções sugeridas\n${fixes.join("\n")}`;

describe("readRegressionReport", () => {
  it("V-03a counts base and unstable failures while approving", () => {
    expect(readRegressionReport(report("aprovada", [row("F-01", "base"), row("F-02", "base"), row("F-03", "instavel")]))).toEqual({ ok: true, counts: { feature: 0, base: 2, unstable: 1 } });
  });
  it("counts the accented unstable classification", () => {
    expect(readRegressionReport(report("aprovada", [row("F-03", "instável")]))).toEqual({ ok: true, counts: { feature: 0, base: 0, unstable: 1 } });
  });
  it("V-03b counts feature failures when a correction section is present", () => {
    expect(readRegressionReport(report("quebras", [row("F-01", "feature"), row("F-02", "base"), row("F-03", "base"), row("F-04", "instavel")], ["### F-01\nAjustar soma."]))).toEqual({ ok: true, counts: { feature: 1, base: 2, unstable: 1 } });
  });
  it("V-03e requires the failures table", () => {
    expect(readRegressionReport("etapa: aprovada\n## Resumo\nTudo passou")).toMatchObject({ ok: false, reason: expect.stringContaining("tabela") });
  });
  it("V-03f requires a suggested correction section for every feature failure", () => {
    expect(readRegressionReport(report("quebras", [row("F-08", "feature")]))).toMatchObject({ ok: false, reason: expect.stringContaining("F-08") });
  });
  it("V-03i approves a report that says the suite was unavailable and has no failures", () => {
    expect(readRegressionReport(`## Resumo\nNão há suíte disponível.\n\n## Falhas\n${header}`)).toEqual({ ok: true, counts: { feature: 0, base: 0, unstable: 0 } });
  });
  it("V-03j rejects unknown failure classifications and names the row", () => {
    expect(readRegressionReport(report("aprovada", [row("F-12", "ignorada")]))).toMatchObject({ ok: false, reason: expect.stringContaining("classificação") });
    expect(readRegressionReport(report("aprovada", [row("F-01", "base"), "| F-12 | teste | ignorada | evidência |"]))).toMatchObject({ ok: false, reason: expect.stringContaining("F-12") });
  });
  it("rejects every unrecognized row in the failures table", () => {
    for (const malformed of [
      "| 1 | teste | feature | evidência |",
      "| F1 | teste | feature | evidência |",
      "| **F-01** | teste | feature | evidência |",
      "F-01 | teste | feature | evidência |",
    ]) {
      expect(readRegressionReport(report("aprovada", [malformed]))).toMatchObject({ ok: false });
    }
  });
  it("accepts an empty failures table and ignores the commands table", () => {
    const empty = `## Falhas\n${header}\n`;
    const commands = `## Comandos\n| Comando | Código de saída | Resultado |\n|---|---|---|\n| pnpm test | 0 | passou |\n\n## Falhas\n${header}`;
    expect(readRegressionReport(empty)).toMatchObject({ ok: true, counts: { feature: 0 } });
    expect(readRegressionReport(commands)).toMatchObject({ ok: true, counts: { feature: 0 } });
  });
  it("accepts prose after an empty failures table", () => {
    expect(readRegressionReport(`## Falhas\n${header}\n\nNenhuma falha encontrada.`)).toMatchObject({ ok: true, counts: { feature: 0 } });
  });
  it("accepts prose after failure rows", () => {
    expect(readRegressionReport(`## Falhas\n${header}\n${row("F-01", "base")}\n\nObservação: a falha já existia.`)).toMatchObject({ ok: true, counts: { base: 1 } });
  });
  it("rejects a failure row after prose begins", () => {
    expect(readRegressionReport(`## Falhas\n${header}\n\nF-01 | teste | feature | evidência`)).toMatchObject({ ok: false, reason: expect.stringContaining("linha de tabela") });
  });
});
