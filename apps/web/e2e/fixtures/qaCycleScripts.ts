import type { SessionScriptStep } from "./sessionScript";

export const QA_FOLDER = "docs/specs/login";
export const PLAN_JOURNEY_PATH = "docs/qa/journeys/login.md";
export const REPORT_ONE_PATH = "docs/qa/reports/2026-11-29-login-rodada-1.md";
export const REPORT_TWO_PATH = "docs/qa/reports/2026-11-29-login-rodada-2.md";
export const SCREENSHOT_ALT = "Tela de login com erro";
export const FIRST_BUG = "Botão de entrar mostra Entar";
export const FIRST_SUMMARY = "Testei a tela de login. O botão de entrar está com o texto errado.";
export const RETEST_RESULT = "Bug corrigido e reteste sem novos achados.";
export const PLAN_FLOWCHART_LABEL = "Fluxograma de login.md";
export const EXECUTION_MESSAGE = "Pode corrigir.";
export const EXECUTION_WAITING_TEXT = "Corrigindo os bugs do relatório.";

const STAGE_PATH = `${QA_FOLDER}/qa/etapa.md`;
const EVIDENCE_PATH = "docs/qa/evidence/login.png";
const BUG_ID = "BUG-20261129-entrar-escrito-entar";
const BUG_PATH = `docs/qa/bugs/${BUG_ID}.md`;
const PNG_BASE64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const PLAN_JOURNEY = ["# Jornada de login", "", "```mermaid", "flowchart TD", "  A[Abrir a tela] --> B[Entrar]", "  B --> C[Ver o painel]", "```", "", "Passo final: ver o painel."].join("\n");

const file = (path: string, content: string): SessionScriptStep => ({ kind: "write_file", path, content });
const stage = (...lines: string[]) => file(STAGE_PATH, `${lines.join("\n")}\n`);
const png: SessionScriptStep = { kind: "write_file", path: EVIDENCE_PATH, content: PNG_BASE64, encoding: "base64" };

const BUG_DOCUMENT = [`# ${BUG_ID}: ${FIRST_BUG}`, "", "- **Status:** open", "- **Impact (user-side):** Friction", "", "## Summary", "", "O botão mostra um erro de digitação.", "", "## Evidence", "", `- ![${SCREENSHOT_ALT}](../evidence/login.png)`].join("\n");
const FIRST_REPORT = ["# Relatório de QA — rodada 1", "", "## Resumo", "", FIRST_SUMMARY, "", "## Achados", "", `- ${BUG_ID}: ${FIRST_BUG}`, "", `![${SCREENSHOT_ALT}](../evidence/login.png)`, "", "Verdict: not ready"].join("\n");
const SECOND_REPORT = ["# Relatório de QA — rodada 2", "", RETEST_RESULT, "", "Verdict: ready"].join("\n");

export const QA_SCRIPT: SessionScriptStep[] = [
  file(PLAN_JOURNEY_PATH, PLAN_JOURNEY),
  stage("etapa: plano"),
  { kind: "text", text: "Plano pronto." },
  { kind: "end_turn" },
  { kind: "wait_message" },
  png,
  file(BUG_PATH, BUG_DOCUMENT),
  file(REPORT_ONE_PATH, FIRST_REPORT),
  stage("etapa: execute", `relatorio: ${REPORT_ONE_PATH}`),
  { kind: "text", text: "Rodada 1 reprovada." },
  { kind: "end_turn" },
  { kind: "wait_message" },
  file(REPORT_TWO_PATH, SECOND_REPORT),
  stage("etapa: aprovada", `relatorio: ${REPORT_TWO_PATH}`),
  { kind: "text", text: "Rodada 2 aprovada." },
  { kind: "end_turn" },
  { kind: "wait_message" },
];

export const QA_EXECUTE_SCRIPT: SessionScriptStep[] = [
  { kind: "text", text: EXECUTION_WAITING_TEXT },
  { kind: "wait_message" },
  stage("etapa: qa"),
  { kind: "end_turn" },
  { kind: "wait_message" },
];
