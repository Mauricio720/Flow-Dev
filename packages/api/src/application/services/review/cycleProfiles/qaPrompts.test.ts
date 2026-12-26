import { describe, expect, it } from "vitest";
import { qaCaveatsPrompt, qaExecutionContinuationPrompt, qaExecutionInitialPrompt, qaExecutionPrompt, qaPlanningPrompt, qaReplacementPrompt, qaReportPath, qaRetestPrompt } from "./qaPrompts";
import { FIX_SAFETY_RULE } from "../fixSafetyRule";
import { FEATURE_TESTS_RULE } from "../../terminal/featureTestsRule";

const FIX_STEPS = "Corrija cada bug em todas as telas e caminhos que o documento dele cita e confira pelos passos de reprodução dele que o resultado esperado aparece; não termine com um bug aberto sem dizer na sua resposta final por que ele não foi corrigido.";
const FOLDER = "docs/specs/login";
const DOCUMENT = `${FOLDER}/qa/etapa.md`;
const REPORT = "docs/qa/reports/2026-11-28-login-rodada-1.md";
const DATE = new Date("2026-11-29T12:00:00Z");
const RULES = `Suba o app conforme docs/qa/README.md e derrube-o ao terminar. Não corrija nada: pule o Passo 7 e registre cada achado no registro de bugs, porque outra sessão corrige. Faça o relatório começar, logo depois do título, com "## Resumo" e 2 a 5 frases em português simples sobre o que foi testado, o que funcionou e o que falhou; em seguida, inclua "## O que depende de você" com as verificações e decisões exclusivas da pessoa operadora, ou "Nada.". Salve o relatório em docs/qa/reports/2026-11-29-login-rodada-1.md e insira cada captura citada com a sintaxe de imagem do Markdown, com o caminho relativo ao relatório. Preserve os rótulos do modelo em cada documento de bug e insira cada captura na seção de evidências com sintaxe de imagem do Markdown e caminho relativo ao documento do bug. Verificações que só uma pessoa pode fazer, como contas reais de serviços externos, e decisões de produto vão em "O que depende de você" e não são bugs. Uma falha da suíte automatizada que também acontece na branch base é preexistente: cite-a no relatório e não a conte como bug. Em cada documento de bug, deixe os passos de reprodução e o resultado esperado que provam a correção. Ao terminar, grave em ${DOCUMENT} a linha "relatorio: " com o caminho do relatório e a etapa pelos bugs abertos desta rodada: "etapa: execute" se algum for Blocks-Completion, Data-Loss ou Trust-Damage, "etapa: ressalvas" se forem só Friction ou Cosmetic e "etapa: aprovada" se não houver bug aberto, mesmo com itens em "O que depende de você".`;
const BLOCKED = `Se não conseguir subir o app ou usar o browser, não continue: grave em ${DOCUMENT} a linha "etapa: bloqueada" e a linha "motivo: " com o que faltou, em uma frase.`;

describe("QA cycle prompts", () => {
  it("V-03a builds the exact planning prompt", () => {
    expect(qaPlanningPrompt({ folder: FOLDER })).toBe(`/flow-dev:qa-report docs/qa Planeje um ciclo de QA limitado aos comportamentos que este trabalho criou ou alterou. Não inclua jornadas vizinhas nem reabra cenários cujo resultado esperado não mudou. Ao terminar, grave em ${DOCUMENT} a linha "etapa: plano". ${FEATURE_TESTS_RULE} ${BLOCKED}`);
  });

  it("V-03b builds the exact test prompt with rules and blocked fallback", () => {
    expect(qaExecutionPrompt({ folder: FOLDER, round: 1, date: DATE })).toBe(`/flow-dev:qa-execution docs/qa Execute o ciclo de QA que você acabou de planejar. ${RULES} ${FEATURE_TESTS_RULE} ${BLOCKED}`);
  });

  it("V-04a requires the report sections and bug image paths relative to their documents", () => {
    const prompt = qaExecutionPrompt({ folder: FOLDER, round: 1, date: DATE });
    expect(prompt).toContain("## Resumo");
    expect(prompt).toContain("2 a 5 frases em português simples");
    expect(prompt).toContain("## O que depende de você");
    expect(prompt).toContain("caminho relativo ao documento do bug");
    expect(prompt).toContain("docs/qa/reports/2026-11-29-login-rodada-1.md");
  });

  it("V-03c builds the exact retest with a controlled report path", () => {
    const prompt = qaRetestPrompt({ folder: FOLDER, reportPath: REPORT, round: 2, date: DATE });
    expect(prompt).toBe(`/flow-dev:qa-execution docs/qa A execução corrigiu os bugs do relatório ${REPORT}. Reteste esses bugs e as jornadas que as correções tocaram. Um problema novo fora dessas jornadas só vira bug se for Blocks-Completion ou Data-Loss; os demais vão para a seção "Fora desta rodada" do relatório, sem bug no registro. ${RULES.replace("rodada-1", "rodada-2")} ${FEATURE_TESTS_RULE} ${BLOCKED}`);
    expect(prompt).toContain("Blocks-Completion ou Data-Loss");
    expect(prompt).toContain("Fora desta rodada");
    expect(prompt).not.toContain("jornada vizinha");
  });

  it("V-04b requires the report sections and bug image paths in a retest prompt", () => {
    const prompt = qaRetestPrompt({ folder: FOLDER, reportPath: REPORT, round: 2, date: DATE });
    expect(prompt).toContain("## Resumo");
    expect(prompt).toContain("## O que depende de você");
    expect(prompt).toContain("caminho relativo ao documento do bug");
    expect(prompt).toContain("docs/qa/reports/2026-11-29-login-rodada-2.md");
  });

  it("V-03d and V-03e build exact initial and continuation execution prompts", () => {
    expect(qaExecutionInitialPrompt({ folder: FOLDER, reportPath: REPORT })).toBe(`Corrija os bugs abertos do relatório de QA ${REPORT}, do maior impacto para o menor, com um teste de regressão por correção (falha antes, passa depois). ${FIX_STEPS} ${FIX_SAFETY_RULE} ${FEATURE_TESTS_RULE} Não altere docs/qa/. Não faça commit, push nem PR sem eu pedir. Ao terminar, grave a linha "etapa: qa" em ${DOCUMENT}.`);
    expect(qaExecutionContinuationPrompt({ folder: FOLDER, reportPath: REPORT })).toBe(`O QA reprovou de novo em ${REPORT}. Corrija os bugs dele como antes. ${FIX_SAFETY_RULE} ${FEATURE_TESTS_RULE} Ao terminar, grave "etapa: qa" em ${DOCUMENT}.`);
  });

  it("V-03f builds the exact caveats prompt", () => {
    expect(qaCaveatsPrompt({ folder: FOLDER, reportPath: REPORT })).toBe(`Corrija o que depende de código nas ressalvas do relatório de QA ${REPORT} (os bugs abertos, conferidos pelos passos de reprodução de cada um), com um teste de regressão por correção. ${FIX_SAFETY_RULE} ${FEATURE_TESTS_RULE} Não altere docs/qa/. Não faça commit, push nem PR sem eu pedir. Ao terminar, grave "etapa: qa" em ${DOCUMENT}.`);
  });

  it("V-03g selects planning, first test, retest, and executor replacement prompts", () => {
    expect(qaReplacementPrompt({ folder: FOLDER, round: 1, role: "qa_plan", reportPath: null, date: DATE })).toBe(qaPlanningPrompt({ folder: FOLDER }));
    expect(qaReplacementPrompt({ folder: FOLDER, round: 1, role: "qa", reportPath: null, date: DATE })).toBe(qaExecutionPrompt({ folder: FOLDER, round: 1, date: DATE }));
    expect(qaReplacementPrompt({ folder: FOLDER, round: 2, role: "qa", reportPath: REPORT, date: DATE })).toBe(qaRetestPrompt({ folder: FOLDER, reportPath: REPORT, round: 2, date: DATE }));
    expect(qaReplacementPrompt({ folder: FOLDER, round: 2, role: "execute", reportPath: REPORT, date: DATE })).toBe(qaExecutionInitialPrompt({ folder: FOLDER, reportPath: REPORT }));
  });

  it("V-03h derives report paths and refuses unsafe folders, reports, and rounds", () => {
    expect(qaReportPath({ folder: FOLDER, round: 8, date: DATE })).toBe("docs/qa/reports/2026-11-29-login-rodada-8.md");
    for (const folder of ["docs/specs/../other", "/tmp/spec", "docs\\specs\\login"]) expect(() => qaPlanningPrompt({ folder })).toThrowError(expect.objectContaining({ reason: "invalid_path" }));
    expect(() => qaExecutionInitialPrompt({ folder: FOLDER, reportPath: "docs/specs/other/report.md" })).toThrowError(expect.objectContaining({ reason: "invalid_path" }));
    expect(() => qaReportPath({ folder: FOLDER, round: 0, date: DATE })).toThrowError(expect.objectContaining({ reason: "invalid_path" }));
  });
});
