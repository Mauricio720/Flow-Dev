import { ROUTE_SWITCH_SCRIPT, type SessionScriptStep } from "./sessionScript";

export const DIRECT_REVIEW_FOLDER = "docs/specs/revisao-na-execucao-direta";
export const DIRECT_REVIEW_CRITERIA_PATH = `${DIRECT_REVIEW_FOLDER}/criterios.md`;
const EXECUTION_REVIEW_REPORT_PATH = `${DIRECT_REVIEW_FOLDER}/revisao.md`;
export const DIRECT_REVIEW_CRITERION = "O cartão mostra os critérios capturados.";
const DIRECT_REVIEW_CRITERIA = `# Critérios de aceite\n\n- CA-01: ${DIRECT_REVIEW_CRITERION}\n- CA-02: A revisão apresenta o veredito da rodada.\n- CA-03: A correção pendente é refeita pela própria sessão.\n- CA-04: A publicação abre sem a aba Revisão.\n\n# Testes previstos\n\n- CA-01: Aprovar critérios pelo cartão.\n- CA-02: Ler o cartão da revisão.\n- CA-03: Corrigir a pendência.\n- CA-04: Abrir a Publicação.\n\n# Fora do escopo\n\n- Publicar no GitHub.\n`;
const DIRECT_REVIEW_BLOCK = `Proposta de critérios.\n\n\`\`\`flow-dev-criterios\narquivo: ${DIRECT_REVIEW_CRITERIA_PATH}\n\`\`\``;
const EXECUTION_REVIEW_BLOCK = `Relatório da rodada.\n\n\`\`\`flow-dev-revisao-da-execucao\narquivo: ${EXECUTION_REVIEW_REPORT_PATH}\n\`\`\``;
const REPORT_TABLE_HEADER = "| Critério | Situação | Evidência ou motivo |\n|---|---|---|";
const reportRow = (id: string, status: string, detail: string) => `| ${id} | ${status} | ${detail} |`;
const executionReviewReport = (verdict: string, rows: string[]) => `# Revisão da execução\n\nveredito: ${verdict}\n\n${REPORT_TABLE_HEADER}\n${rows.join("\n")}\n`;

const ROUND_ONE_REPORT = executionReviewReport("pendente", [
  reportRow("CA-01", "cumprido", "CriteriaCard.tsx:12"),
  reportRow("CA-02", "cumprido", "ReviewCard.tsx:20"),
  reportRow("CA-03", "pendente", "falta refazer a correção na sessão"),
  reportRow("CA-04", "cumprido", "PublicationTab.tsx:8"),
]);
const ROUND_TWO_REPORT = executionReviewReport("aprovada", [
  reportRow("CA-01", "cumprido", "CriteriaCard.tsx:12"),
  reportRow("CA-02", "cumprido", "ReviewCard.tsx:20"),
  reportRow("CA-03", "cumprido", "FixFlow.ts:31"),
  reportRow("CA-04", "cumprido", "PublicationTab.tsx:8"),
]);

export const DIRECT_REVIEW_ROUTE_SCRIPT: SessionScriptStep[] = [
  { kind: "write_file", path: DIRECT_REVIEW_CRITERIA_PATH, content: DIRECT_REVIEW_CRITERIA },
  { kind: "text", text: DIRECT_REVIEW_BLOCK },
  { kind: "end_turn" },
  { kind: "wait_message" },
  { kind: "text", text: "Implementei os critérios aprovados." },
  { kind: "end_turn" },
  { kind: "wait_message" },
  { kind: "text", text: "Corrigi a pendência da revisão." },
  { kind: "end_turn" },
];

export const EXECUTION_REVIEW_SCRIPT: SessionScriptStep[] = [
  { kind: "write_file", path: EXECUTION_REVIEW_REPORT_PATH, content: ROUND_ONE_REPORT },
  { kind: "text", text: EXECUTION_REVIEW_BLOCK },
  { kind: "end_turn" },
  { kind: "wait_message" },
  { kind: "write_file", path: EXECUTION_REVIEW_REPORT_PATH, content: ROUND_TWO_REPORT },
  { kind: "text", text: EXECUTION_REVIEW_BLOCK },
  { kind: "end_turn" },
];

const ROUTE_SWITCH_STEPS_BEFORE_CONFIRMATION = 5;

export const SWITCHED_REVIEW_ROUTE_SCRIPT: SessionScriptStep[] = [...ROUTE_SWITCH_SCRIPT.slice(0, ROUTE_SWITCH_STEPS_BEFORE_CONFIRMATION), ...DIRECT_REVIEW_ROUTE_SCRIPT];
