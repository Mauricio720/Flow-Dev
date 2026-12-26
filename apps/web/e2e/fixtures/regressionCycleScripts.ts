import type { SessionScriptStep } from "./sessionScript";

export const REGRESSION_FOLDER = "docs/specs/login";
export const FIXED_CODE_PATH = "src/login.ts";
export const BROKEN_CAUSE = "Causa: o botão ainda mostra Entar.";

const STAGE_PATH = `${REGRESSION_FOLDER}/regressao/etapa.md`;
const REPORT_ONE_PATH = `${REGRESSION_FOLDER}/regressao/2026-12-23-rodada-1.md`;
const REPORT_TWO_PATH = `${REGRESSION_FOLDER}/regressao/2026-12-23-rodada-2.md`;
const TABLE_HEADER = ["| ID | Teste | Classificação | Evidência |", "| --- | --- | --- | --- |"];

const file = (path: string, content: string): SessionScriptStep => ({ kind: "write_file", path, content });
const stage = (...lines: string[]) => file(STAGE_PATH, `${lines.join("\n")}\n`);
const finish = (text: string): SessionScriptStep[] => [{ kind: "text", text }, { kind: "end_turn" }, { kind: "wait_message" }];

const BROKEN_REPORT = ["## Resumo", "", "Uma quebra causada pela feature.", "", "## Comandos", "", "| Comando | Código de saída | Resultado |", "| --- | --- | --- |", "| pnpm test | 1 | 1 falha |", "", "## Falhas", "", ...TABLE_HEADER, "| F-01 | src/login.test.ts › botão | feature | passa na base, falha aqui |", "", "## Correções sugeridas", "", "### F-01", "", BROKEN_CAUSE].join("\n");
export const CLEAN_REPORT = ["## Resumo", "", "A suíte completa passou.", "", "## Comandos", "", "| Comando | Código de saída | Resultado |", "| --- | --- | --- |", "| pnpm test | 0 | passou |", "", "## Falhas", "", ...TABLE_HEADER].join("\n");

export const REGRESSION_SCRIPT: SessionScriptStep[] = [
  file(REPORT_ONE_PATH, BROKEN_REPORT),
  stage("etapa: quebras", `relatorio: ${REPORT_ONE_PATH}`),
  ...finish("Rodada 1 com uma quebra."),
  file(REPORT_TWO_PATH, CLEAN_REPORT),
  stage("etapa: aprovada", `relatorio: ${REPORT_TWO_PATH}`),
  ...finish("Rodada 2 aprovada."),
];

export const REGRESSION_EXECUTE_SCRIPT: SessionScriptStep[] = [
  file(FIXED_CODE_PATH, "export const loginLabel = 'Entrar';\n"),
  stage("etapa: regressao"),
  ...finish("Quebra corrigida."),
];
