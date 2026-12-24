import { describe, expect, it } from "vitest";
import { readRegressionReport } from "../regressionReport";
import { regressionFixPrompt, regressionRerunPrompt, regressionRunPrompt } from "./regressionPrompts";

const folder = "docs/specs/login";
const report = `${folder}/regressao/2026-12-23-rodada-2.md`;
const date = new Date("2026-12-23T12:00:00Z");

describe("regression cycle prompts", () => {
  it("V-06a asks for one unit and integration run without the full e2e and the ordered BR-02 classifications", () => {
    const prompt = regressionRunPrompt({ folder, round: 1, date });
    expect(prompt).toContain("uma vez a suíte completa de testes unitários e de integração");
    expect(prompt).toContain("Não rode o e2e completo");
    expect(prompt).toContain("git merge-base");
    expect(prompt.indexOf("instável;")).toBeLessThan(prompt.indexOf("base;"));
    expect(prompt.indexOf("base;")).toBeLessThan(prompt.indexOf("possível, feature."));
    expect(prompt).toContain("cópia temporária fora da pasta do trabalho e remova a cópia");
    expect(prompt).toContain("Espere a suíte terminar");
    const example = prompt.slice(prompt.indexOf("## Falhas"), prompt.indexOf("\n\n## Correções sugeridas") + "\n\n## Correções sugeridas\n### F-01\nCausa, arquivos e mudança sugerida.".length);
    expect(readRegressionReport(example)).toEqual({ ok: true, counts: { feature: 1, base: 1, unstable: 1 } });
    expect(prompt).toContain(`${folder}/regressao/2026-12-23-rodada-1.md`);
    expect(regressionRerunPrompt({ folder, round: 2, date })).toContain("rodada 2");
  });
  it("V-06a rejects unsafe folders", () => {
    expect(() => regressionRunPrompt({ folder: "../outside", round: 1, date })).toThrowError(expect.objectContaining({ reason: "invalid_path" }));
  });
  it("V-06b asks to apply suggested fixes and repeat only failed tests", () => {
    const prompt = regressionFixPrompt({ folder, reportPath: report });
    expect(prompt).toContain(report);
    expect(prompt).toContain("Repita só os testes que falharam");
    expect(prompt).toContain("Não enfraqueça, pule nem apague testes");
    expect(prompt).toContain(`etapa: regressao em ${folder}/regressao/etapa.md`);
  });
});
