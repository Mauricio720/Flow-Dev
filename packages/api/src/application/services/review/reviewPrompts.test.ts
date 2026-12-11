import { describe, expect, it } from "vitest";
import { codexTurnInput } from "../terminal/codex/codexTurnInput";
import { batchCaveatsPrompt, batchContinuePrompt, batchRetryPrompt, batchStartPrompt, caveatsPrompt, executeContinuation, executeInitialPrompt, reviewContinuation, reviewInitialPrompt, stageDocumentPath } from "./reviewPrompts";
import { stageNotUpdatedReason } from "./reviewCopy";

const FOLDER = "docs/specs/x";
const DOCUMENT = `${FOLDER}/reviews/etapa.md`;
const REPORT = `${FOLDER}/reviews/review-004.md`;
const PARTIAL_NOTE = "Há tarefas não concluídas: faça a revisão parcial e marque o relatório como parcial.";
const REVIEW_INITIAL = `/flow-dev:spec-conformance Revise a feature inteira contra a spec e as tarefas da pasta ${FOLDER}. Salve o relatório em ${FOLDER}/reviews/ com o próximo número livre e registre a linha na "Revisão final" do _tasks.md. Ao terminar, grave em ${DOCUMENT} a linha "etapa: execute" se o veredito for REPROVADO, "etapa: aprovada" se for APROVADO ou "etapa: ressalvas" se for APROVADO COM RESSALVAS, e a linha "relatorio: " com o caminho do relatório.`;

function expectInvalidPath(run: () => string) {
  expect(run).toThrowError(expect.objectContaining({ reason: "invalid_path" }));
}

describe("review cycle prompts", () => {
  it("V-03a builds the exact initial review prompt", () => {
    expect(stageDocumentPath(FOLDER)).toBe(DOCUMENT);
    expect(reviewInitialPrompt({ folder: FOLDER, partial: false })).toBe(REVIEW_INITIAL);
  });

  it("V-03b builds the exact continuation and appends the partial note only to review prompts", () => {
    expect(reviewContinuation({ folder: FOLDER, partial: false })).toBe(`A execução terminou as correções. Revise de novo a feature com a mesma skill, conferindo as correções, o registro de correções ao lado do relatório anterior e tudo o que as correções tocaram. Salve um relatório novo em ${FOLDER}/reviews/ e atualize ${DOCUMENT} como na primeira vez.`);
    expect(reviewInitialPrompt({ folder: FOLDER, partial: true })).toBe(`${REVIEW_INITIAL} ${PARTIAL_NOTE}`);
    expect(reviewContinuation({ folder: FOLDER, partial: true })).toBe(`A execução terminou as correções. Revise de novo a feature com a mesma skill, conferindo as correções, o registro de correções ao lado do relatório anterior e tudo o que as correções tocaram. Salve um relatório novo em ${FOLDER}/reviews/ e atualize ${DOCUMENT} como na primeira vez. ${PARTIAL_NOTE}`);
    expect(executeInitialPrompt({ folder: FOLDER, reportPath: REPORT })).not.toContain(PARTIAL_NOTE);
    expect(executeContinuation({ folder: FOLDER, reportPath: REPORT })).not.toContain(PARTIAL_NOTE);
  });

  it("V-03c builds exact execution and caveats prompts with the fix ledger and protected files", () => {
    const ledger = `${FOLDER}/reviews/correcoes-004.md`;
    const rules = `Para cada achado, corrija todos os locais listados em "Onde", crie o teste de regressão que ele pede e rode a "Conferência" dele até ela passar. Registre cada achado em ${ledger} (crie o arquivo se não existir e acrescente ao que já houver) numa linha da tabela | Achado | Status | Teste de regressão | Conferência |, com o status "corrigido" ou "bloqueado: <motivo>" e o comando da conferência com o resultado. Não termine com um achado sem linha nesse registro. Não altere os relatórios de revisão; altere a spec só para registrar o que um achado pedir.`;
    const protections = `${rules} Não faça commit, push nem PR sem eu pedir.`;
    expect(executeInitialPrompt({ folder: FOLDER, reportPath: REPORT })).toBe(`Corrija os achados do relatório ${REPORT}, na ordem do "Prompt de correção" dele, e rode as verificações que ele pede antes de terminar. ${protections} Ao terminar, grave a linha "etapa: review" em ${DOCUMENT}.`);
    expect(executeContinuation({ folder: FOLDER, reportPath: REPORT })).toBe(`A revisão reprovou de novo em ${REPORT}. Corrija os achados dele como antes, registrando cada um em ${ledger}, e, ao terminar, grave "etapa: review" em ${DOCUMENT}.`);
    expect(caveatsPrompt({ folder: FOLDER, reportPath: REPORT })).toBe(`Corrija os achados do relatório ${REPORT} que estão no "Prompt de correção" dele, na ordem dele, e rode as verificações que ele pede antes de terminar. ${protections} Ao terminar, grave "etapa: review" em ${DOCUMENT}.`);
    expect(batchStartPrompt({ reportPath: REPORT, batchNumber: 2 })).toContain(`Registre cada achado em ${ledger}`);
  });

  it("V-03a/b/c builds batch prompts with only the report path and batch number", () => {
    const start = batchStartPrompt({ reportPath: REPORT, batchNumber: 2 });
    expect(start).toContain("lote 2");
    expect(start).toContain(REPORT);
    expect(start).toContain("rode as verificações do lote");
    expect(start).toContain('"etapa: review" e "lote: 2"');
    expect(start).not.toContain("backend");
    expect(start).not.toContain("achados");
    expect(batchContinuePrompt({ reportPath: REPORT, batchNumber: 3 })).toContain("lote 3");
    expect(batchCaveatsPrompt({ reportPath: REPORT, batchNumber: 2 })).toContain("Corrija as ressalvas do lote 2");
  });

  it("V-03e names the failed batch and keeps the existing whole-report reason", () => {
    expect(stageNotUpdatedReason({ stagePath: DOCUMENT, batch: { number: 2, label: "backend" } })).toBe(`A sessão de correção do lote 2 (backend) terminou sem atualizar ${DOCUMENT}.`);
    expect(stageNotUpdatedReason({ stagePath: DOCUMENT })).toBe(`A sessão de execução terminou sem atualizar ${DOCUMENT}.`);
  });

  it("V-03d gives a replacement session the initial prompt and current report", () => {
    expect(executeInitialPrompt({ folder: FOLDER, reportPath: REPORT })).toContain(REPORT);
    expect(reviewInitialPrompt({ folder: FOLDER, partial: false })).toBe(REVIEW_INITIAL);
  });

  it("V-03e refuses unsafe folders and reports outside the task folder", () => {
    for (const folder of ["docs/specs/../x", "/tmp/spec", "docs\\specs\\x"]) expectInvalidPath(() => stageDocumentPath(folder));
    expectInvalidPath(() => executeInitialPrompt({ folder: FOLDER, reportPath: "docs/specs/y/reviews/review-004.md" }));
  });

  it("V-03f routes the initial review prompt to the spec-conformance skill in Codex", () => {
    const result = codexTurnInput({ prompt: reviewInitialPrompt({ folder: FOLDER, partial: false }), contextDir: "/session/context" });
    expect(result.input[0]).toEqual({ type: "skill", name: "spec-conformance", path: "/session/context/skills/spec-conformance/SKILL.md" });
  });

  it("V-09b builds the criteria review prompt against the Issue and the approved criteria, without _tasks.md", () => {
    const prompt = reviewInitialPrompt({ folder: FOLDER, partial: false, basis: "criteria" });
    expect(prompt.startsWith("/flow-dev:spec-conformance Revise as mudanças deste trabalho (os commits da branch do trabalho e as mudanças não commitadas) contra a Issue e os critérios aprovados que estão abaixo, além das regras do projeto")).toBe(true);
    expect(prompt).toContain(`Salve o relatório em ${FOLDER}/reviews/ com o próximo número livre.`);
    expect(prompt).toContain(`grave em ${DOCUMENT} a linha "etapa: execute"`);
    expect(prompt).not.toContain("_tasks.md");
    expect(reviewInitialPrompt({ folder: "docs/specs/issue-42", partial: false, basis: "issue" })).toContain("sem critérios aprovados. Marque o relatório como \"sem critérios\".");
  });

  it("V-09d adds the criteria rule to every execution prompt of a direct basis only", () => {
    for (const basis of ["criteria", "issue"] as const) {
      expect(executeInitialPrompt({ folder: FOLDER, reportPath: REPORT, basis }).endsWith("Não altere os critérios.")).toBe(true);
      expect(executeContinuation({ folder: FOLDER, reportPath: REPORT, basis }).endsWith("Não altere os critérios.")).toBe(true);
      expect(caveatsPrompt({ folder: FOLDER, reportPath: REPORT, basis }).endsWith("Não altere os critérios.")).toBe(true);
      expect(reviewContinuation({ folder: FOLDER, partial: false, basis })).not.toContain("_tasks.md");
    }
    expect(executeInitialPrompt({ folder: FOLDER, reportPath: REPORT, basis: "tasks" })).toBe(executeInitialPrompt({ folder: FOLDER, reportPath: REPORT }));
    expect(executeInitialPrompt({ folder: FOLDER, reportPath: REPORT })).not.toContain("Não altere os critérios.");
  });
});
