import { CLEAN_REPORT, REGRESSION_FOLDER } from "./regressionCycleScripts";
import type { SessionScriptStep } from "./sessionScript";

export const CONFLICT_FILE = "src/login.ts";
export const RESOLVE_MESSAGE = "Pode resolver.";
export const FIRST_RESOLUTION = { run: 1, label: "Entrar no sistema", reason: "Mantém o texto corrigido do trabalho com o complemento da base." };
export const SECOND_RESOLUTION = { run: 2, label: "Iniciar sessão no sistema", reason: "Junta o verbo novo da base com o complemento do trabalho." };

export const loginFile = (label: string) => `export const loginLabel = '${label}';\n`;
export const regressionDoneText = (run: number) => `Regressão ${run} aprovada.`;

type Resolution = typeof FIRST_RESOLUTION;

const STAGE_PATH = `${REGRESSION_FOLDER}/regressao/etapa.md`;

const file = (path: string, content: string): SessionScriptStep => ({ kind: "write_file", path, content });
const stage = (state: string, report: string) => file(STAGE_PATH, `etapa: ${state}\nrelatorio: ${report}\n`);
const REPORT_LINE_PREFIX = "relatorio: ";
const UNNAMED_REPORT = `${REGRESSION_FOLDER}/regressao/integracao-sem-nome.md`;
const finish = (text: string): SessionScriptStep[] => [{ kind: "text", text }, { kind: "end_turn" }, { kind: "wait_message" }];

function resolutionSteps({ label, reason }: Resolution): SessionScriptStep[] {
  const table = ["| Arquivo | Decisão | Motivo |", "| --- | --- | --- |", `| ${CONFLICT_FILE} | combinado | ${reason} |`, ""].join("\n");
  return [file(CONFLICT_FILE, loginFile(label)), { ...file(UNNAMED_REPORT, table), pathFromPrompt: REPORT_LINE_PREFIX }, { ...stage("integrada", "{{value}}"), valueFromPrompt: REPORT_LINE_PREFIX }, ...finish("Conflito resolvido.")];
}

export function integrationScript(resolution: Resolution, { waitsForMessage = false } = {}): SessionScriptStep[] {
  const hold: SessionScriptStep[] = waitsForMessage ? [{ kind: "wait_message" }] : [];
  return [{ kind: "text", text: "Resolvendo o conflito." }, ...hold, ...resolutionSteps(resolution)];
}

export function approvedRegressionScript(run: number): SessionScriptStep[] {
  const report = `${REGRESSION_FOLDER}/regressao/2026-12-29-conflito-${run}.md`;
  return [file(report, CLEAN_REPORT), stage("aprovada", report), ...finish(regressionDoneText(run))];
}
