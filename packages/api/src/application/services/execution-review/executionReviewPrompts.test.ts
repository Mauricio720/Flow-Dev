import { describe, expect, it } from "vitest";
import type { RefusalReason } from "./executionReviewBlock";
import { REVIEW_E2E_RULE, fixRequestPrompt, refusalPrompt, reviewRequestPrompt } from "./executionReviewPrompts";
import { FEATURE_TESTS_RULE } from "../terminal/featureTestsRule";

const REPORT_PATH = "docs/specs/login-sem-senha/revisao.md";
const request = (round: number) => reviewRequestPrompt({ criteriaPath: "docs/specs/login-sem-senha/criterios.md", criteriaVersion: 3, criteriaContent: "CA-01 entra sem senha", round, reportPath: REPORT_PATH });

describe("execution review prompts", () => {
  it("V-03a asks the first review with the criteria, the limits and the block format", () => {
    const prompt = request(1);
    expect(prompt).toContain("`docs/specs/login-sem-senha/criterios.md` (versão 3");
    expect(prompt).toContain("CA-01 entra sem senha");
    for (const limit of ["não confira regras do projeto", "não corrija", "não altere os critérios"]) expect(prompt).toContain(limit);
    expect(prompt).toContain("```flow-dev-revisao-da-execucao\narquivo: docs/specs/login-sem-senha/revisao.md\n```");
    expect(prompt).toContain(FEATURE_TESTS_RULE);
    expect(prompt).not.toContain("Confira as correções da rodada anterior");
  });

  it("V-03b asks to check the previous corrections from round 2", () => {
    expect(request(2)).toContain(`Confira as correções da rodada anterior em \`${REPORT_PATH}\`.`);
    expect(request(2)).toContain(FEATURE_TESTS_RULE);
  });

  it("asks every review round to reuse e2e results, run them together and keep earlier classifications", () => {
    for (const round of [1, 2]) expect(request(round).endsWith(REVIEW_E2E_RULE)).toBe(true);
    for (const limit of ["já passou nesta sessão", "em um só comando", "rode só ele mais uma vez, sozinho", "mantém a classificação"]) expect(REVIEW_E2E_RULE).toContain(limit);
  });

  it("V-03c asks for the fix without guidance", () => {
    const prompt = fixRequestPrompt({ round: 2, reportPath: REPORT_PATH });
    expect(prompt).toContain("A revisão da rodada 2 marcou pendências em `docs/specs/login-sem-senha/revisao.md`");
    expect(prompt).toContain("sem alterar os critérios nem o relatório");
    expect(prompt).toContain("rode as verificações");
    expect(prompt).toContain(FEATURE_TESTS_RULE);
    expect(prompt).not.toContain("Orientação da operadora");
  });

  it("V-03d puts the operator guidance before the fix request", () => {
    const prompt = fixRequestPrompt({ round: 2, reportPath: REPORT_PATH, guidance: "use o dublê de e-mail dos testes" });
    expect(prompt.startsWith("Orientação da operadora:\nuse o dublê de e-mail dos testes\n\n")).toBe(true);
    expect(prompt).toContain("A revisão da rodada 2 marcou pendências");
    expect(prompt).toContain(FEATURE_TESTS_RULE);
  });

  it("V-03e refuses with a distinct readable reason for each of the five cases", () => {
    const reasons: RefusalReason[] = ["block_format", "path_outside", "missing_file", "repeated_version", "unreadable_verdict"];
    const prompts = reasons.map(refusalPrompt);
    expect(new Set(prompts).size).toBe(5);
    expect(refusalPrompt("missing_file")).toBe("O relatório não foi aceito: o arquivo do relatório não existe. Corrija e termine a mensagem com o bloco de novo.");
  });
});
