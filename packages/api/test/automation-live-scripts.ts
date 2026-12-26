import type { SessionPurposeKind } from "../src/application/terminal/sessionPurposeKind";
import type { ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";
import { FOLDER } from "./plan-support";
import { completeTask } from "./plan-run-step-support";

export const PULL_REQUEST_URL = "https://github.com/acme/private/pull/57";
export const REPORT_SECRET = "SEGREDO-DO-RELATORIO";

export const write = (path: string, content: string): ScriptStep => ({ kind: "write_file", path, content });
export const END: ScriptStep[] = [{ kind: "end_turn" }, { kind: "wait_message" }];
export const IDLE: ScriptStep[] = [{ kind: "text", text: "Sem instruções." }, ...END];
export const CRASH: ScriptStep[] = [{ kind: "crash" }];
export const WAIT: ScriptStep[] = [{ kind: "wait_message" }];

export function reviewTurn(number: string, stage: "aprovada" | "ressalvas" | "execute"): ScriptStep[] {
  const report = `${FOLDER}/reviews/review-${number}.md`;
  return [write(report, `Relatório ${REPORT_SECRET}`), write(`${FOLDER}/reviews/etapa.md`, `etapa: ${stage}\nrelatorio: ${report}\n`), ...END];
}

export const REVIEW_FIX: ScriptStep[] = [write(`${FOLDER}/reviews/etapa.md`, "etapa: review\n"), ...END];

const table = ["| ID | Teste | Classificação | Evidência |", "| --- | --- | --- | --- |"];
const regressionReport = (failures: string[]) => ["## Resumo", "", REPORT_SECRET, "", "## Comandos", "", "| Comando | Código de saída | Resultado |", "| --- | --- | --- |", `| pnpm test | ${failures.length} | ${failures.length ? "falhou" : "passou"} |`, "", "## Falhas", "", ...table, ...failures, ...(failures.length ? ["", "## Correções sugeridas", "", "### F-01", "", "Trocar o texto do botão."] : [])].join("\n");

export function regressionTurn(round: number, stage: "aprovada" | "quebras"): ScriptStep[] {
  const report = `${FOLDER}/regressao/2026-12-23-rodada-${round}.md`;
  const failures = stage === "quebras" ? ["| F-01 | src/login.test.ts › botão | feature | passa na base, falha aqui |"] : [];
  return [write(report, regressionReport(failures)), write(`${FOLDER}/regressao/etapa.md`, `etapa: ${stage}\nrelatorio: ${report}\n`), ...END];
}

export const REGRESSION_FIX: ScriptStep[] = [write("src/login.ts", "export const loginLabel = 'Entrar';\n"), write(`${FOLDER}/regressao/etapa.md`, "etapa: regressao\n"), ...END];

const qaReport = (round: number) => `docs/qa/reports/2026-11-29-login-rodada-${round}.md`;
const QA_STAGE = `${FOLDER}/qa/etapa.md`;
export const QA_PLAN: ScriptStep[] = [write(QA_STAGE, "etapa: plano\n"), ...END];

export function qaRound(round: number, stage: "aprovada" | "execute"): ScriptStep[] {
  return [write(qaReport(round), `# Relatório de QA\n\nVerdict: ${stage === "aprovada" ? "ready" : "not ready"}\n`), write(QA_STAGE, `relatorio: ${qaReport(round)}\netapa: ${stage}\n`), ...END];
}

export const QA_FIX: ScriptStep[] = [write(QA_STAGE, "etapa: qa\n"), ...END];

const publicationReport = (lines: string[]): ScriptStep[] => [{ kind: "write_file", path: ".flow-spec/publicacao/relatorio.md", pathFromPrompt: "Relatório: ", content: [...lines, "", "## Commits", "- feat: login", ""].join("\n"), shell: true }, { kind: "end_turn" }];

export const publicationTurn = () => publicationReport(["status: OPENED", `url: ${PULL_REQUEST_URL}`]);
export const blockedPublication = (reason: string) => publicationReport(["status: BLOCKED", `reason: ${reason}`]);

export const QUESTION = "Qual texto usar no botão?";
export const ASK: ScriptStep = { kind: "ask", questions: [{ question: QUESTION, header: "Botão", multiSelect: false, options: [{ label: "Entrar", description: "Atual" }, { label: "Acessar", description: "Novo" }] }] };

export type PurposeScript = (index: number) => ScriptStep[];
export type Scripts = Partial<Record<SessionPurposeKind, PurposeScript>>;

export const APPROVING: Scripts = {
  plan_item: (index) => completeTask(`0${index + 1}`),
  review: () => reviewTurn("001", "aprovada"),
  qa: () => [...QA_PLAN, ...qaRound(1, "aprovada")],
  regression: () => regressionTurn(1, "aprovada"),
  publish: publicationTurn,
  manual_test: () => IDLE,
};
