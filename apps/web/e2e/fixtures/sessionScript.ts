import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { terminalStateDirectory } from "./sessionFiles";

export const sessionScriptDirectory = join(terminalStateDirectory, "session-scripts");

export type SessionScriptStep = Record<string, unknown> & { kind: string };

export const VISIBILITY_QUESTION = "Quem pode ver os comentários?";
export const CHECKS_QUESTION = "Quais verificações rodar?";
const QUESTIONS = [
  { question: VISIBILITY_QUESTION, header: "Visibilidade", multiSelect: false, options: [{ label: "Só membros (Recomendado)", description: "Apenas quem é do projeto" }, { label: "Qualquer pessoa", description: "Também visitantes" }] },
  { question: CHECKS_QUESTION, header: "Verificações", multiSelect: true, options: [{ label: "lint", description: "ESLint" }, { label: "test", description: "Vitest" }] },
];
const BASH_SUGGESTION = { type: "addRules", behavior: "allow", destination: "session", rules: [{ toolName: "Bash", ruleContent: "pnpm test:*" }] };

export const JOURNEY_SCRIPT: SessionScriptStep[] = [
  { kind: "text", text: "Vou começar pela análise." },
  { kind: "ask", questions: QUESTIONS },
  { kind: "permission", toolName: "Bash", input: { command: "pnpm test", description: "Roda os testes" }, suggestions: [BASH_SUGGESTION] },
  { kind: "end_turn" },
  { kind: "wait_message" },
  { kind: "text", text: "Lint rodado." },
  { kind: "end_turn" },
];

export const ROUTE_SWITCH_OPENING = "Vou analisar.";
export const BUTTON_TEXT_QUESTION = "Qual texto o botão deve mostrar?";
export const ROUTE_SWITCH_EXPLANATION = "Com a resposta, a mudança fica só no texto de uma tela e segue os padrões do repositório.";
export const ROUTE_SWITCH_SUMMARY = "Mudança de texto em uma tela, sem regra nova.";
export const ROUTE_SWITCH_REASONS = ["As respostas fixaram o texto e a tela.", "Segue o padrão de planningCopy.ts."];
export const ROUTE_SWITCH_FENCE = "flow-dev-troca-de-rota";
export const ROUTE_SWITCH_CLOSING = "Implementando.";
const BUTTON_TEXT_QUESTIONS = [{ question: BUTTON_TEXT_QUESTION, header: "Texto", multiSelect: false, options: [{ label: "Entrar (Recomendado)", description: "Corrige o erro de digitação" }, { label: "Acessar", description: "Troca a palavra" }] }];
const ROUTE_SWITCH_BLOCK = ["```" + ROUTE_SWITCH_FENCE, "rota: execucao_direta", `resumo: ${ROUTE_SWITCH_SUMMARY}`, ...ROUTE_SWITCH_REASONS.map((reason) => `- ${reason}`), "```"].join("\n");

export const ROUTE_SWITCH_SCRIPT: SessionScriptStep[] = [
  { kind: "text", text: ROUTE_SWITCH_OPENING },
  { kind: "ask", questions: BUTTON_TEXT_QUESTIONS },
  { kind: "text", text: `${ROUTE_SWITCH_EXPLANATION}\n\n${ROUTE_SWITCH_BLOCK}` },
  { kind: "end_turn" },
  { kind: "wait_message" },
  { kind: "text", text: ROUTE_SWITCH_CLOSING },
  { kind: "end_turn" },
];

export const WORKTREE_SESSION_TEXT = "Trabalhando no worktree da Issue.";
export const WORKTREE_SCRIPT: SessionScriptStep[] = [{ kind: "text", text: WORKTREE_SESSION_TEXT }, { kind: "end_turn" }];

export const DIRECT_REVIEW_CRITERIA_PATH = "docs/specs/revisao-na-execucao-direta/criterios.md";
const DIRECT_REVIEW_CRITERIA = "# Critérios de aceite\n\n- CA-01: O cartão mostra os critérios capturados.\n- CA-02: A revisão aprovada apresenta seu relatório.\n\n# Testes previstos\n\n- CA-01: Aprovar critérios pelo cartão.\n- CA-02: Abrir relatório da revisão.\n\n# Fora do escopo\n\n- Publicar no GitHub.\n";
const DIRECT_REVIEW_BLOCK = `Proposta de critérios.\n\n\`\`\`flow-dev-criterios\narquivo: ${DIRECT_REVIEW_CRITERIA_PATH}\n\`\`\``;
const REVIEW_REPORT_PATH = "docs/specs/revisao-na-execucao-direta/reviews/review-001.md";
const REVIEW_STAGE_PATH = "docs/specs/revisao-na-execucao-direta/reviews/etapa.md";
const DIRECT_REVIEW_REPORT = "# Relatório aprovado\n\n## Veredito: APROVADO\n\nOs critérios aprovados foram atendidos.\n\n## Achados\n\n### M-1 (Menor) — Nome pouco claro no cartão\n- **Onde:** `CriteriaCard.tsx:12`\n- **Problema:** o nome não diz o que o cartão mostra.\n";

export const DIRECT_REVIEW_ROUTE_SCRIPT: SessionScriptStep[] = [
  { kind: "write_file", path: DIRECT_REVIEW_CRITERIA_PATH, content: DIRECT_REVIEW_CRITERIA },
  { kind: "text", text: DIRECT_REVIEW_BLOCK },
  { kind: "end_turn" },
  { kind: "wait_message" },
  { kind: "text", text: "Implementei os critérios aprovados." },
  { kind: "end_turn" },
];

export const DIRECT_REVIEW_SCRIPT: SessionScriptStep[] = [
  { kind: "write_file", path: REVIEW_REPORT_PATH, content: DIRECT_REVIEW_REPORT },
  { kind: "write_file", path: REVIEW_STAGE_PATH, content: `etapa: aprovada\nrelatorio: ${REVIEW_REPORT_PATH}\n` },
  { kind: "text", text: "Revisão aprovada." },
  { kind: "end_turn" },
];

export type ScriptPurpose = "route" | "review" | "review_execute" | "qa" | "qa_execute" | "manual_test";

export async function writeSessionScript(clonePath: string, steps: SessionScriptStep[], purpose?: ScriptPurpose) {
  await mkdir(sessionScriptDirectory, { recursive: true });
  const prefix = purpose ? `${purpose}-` : "";
  const file = join(sessionScriptDirectory, `${prefix}${createHash("sha256").update(clonePath).digest("hex")}.json`);
  await writeFile(file, JSON.stringify(steps));
}

export const INBOX_SESSION_OPENING = "Vou conferir o texto do botão.";
export const INBOX_SESSION_CLOSING = "Texto definido.";
export const INBOX_QUESTION_SCRIPT: SessionScriptStep[] = [
  { kind: "text", text: INBOX_SESSION_OPENING },
  { kind: "ask", questions: BUTTON_TEXT_QUESTIONS },
  { kind: "text", text: INBOX_SESSION_CLOSING },
  { kind: "end_turn" },
];
