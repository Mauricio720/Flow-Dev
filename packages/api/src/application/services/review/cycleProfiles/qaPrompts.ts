import { TaskError } from "../../tasks/taskErrors";
import { requireRelativePath } from "../../terminal/taskPlanPrompts";
import { qaStageDocumentPath } from "./qaStageDocumentPath";

const QA_REPORT_DIRECTORY = "docs/qa/reports/";
const QA_REPORT_PROMPT_RULES = "Suba o app conforme docs/qa/README.md e derrube-o ao terminar. Não corrija nada: pule o Passo 7 e registre cada achado no registro de bugs, porque outra sessão corrige. Faça o relatório começar, logo depois do título, com \"## Resumo\" e 2 a 5 frases em português simples sobre o que foi testado, o que funcionou e o que falhou; em seguida, inclua \"## O que depende de você\" com as verificações e decisões exclusivas da pessoa operadora, ou \"Nada.\". Salve o relatório em {relatorio} e insira cada captura citada com a sintaxe de imagem do Markdown, com o caminho relativo ao relatório. Preserve os rótulos do modelo em cada documento de bug e insira cada captura na seção de evidências com sintaxe de imagem do Markdown e caminho relativo ao documento do bug. Ao terminar, grave em {documento} a linha \"relatorio: \" com o caminho do relatório e a linha \"etapa: execute\" se o Verdict for not ready, \"etapa: aprovada\" se for ready ou \"etapa: ressalvas\" se for ready with blocked items.";
const QA_BLOCKED_RULE = "Se não conseguir subir o app ou usar o browser, não continue: grave em {documento} a linha \"etapa: bloqueada\" e a linha \"motivo: \" com o que faltou, em uma frase.";

export type QaPromptCycle = { folder: string; round: number; role: "qa_plan" | "qa" | "execute" };
export type QaReportPathInput = { folder: string; round: number; date: Date };

function safeFolder(folder: string) {
  return requireRelativePath(folder);
}

function documentPath(folder: string) {
  return qaStageDocumentPath(safeFolder(folder));
}

function safeReportPath(path: string) {
  const safe = requireRelativePath(path);
  if (!safe.startsWith(QA_REPORT_DIRECTORY) || !safe.endsWith(".md")) throw new TaskError("invalid_path");
  return safe;
}

function validateRound(round: number) {
  if (!Number.isSafeInteger(round) || round < 1) throw new TaskError("invalid_path");
}

function reportRules(reportPath: string, folder: string) {
  return QA_REPORT_PROMPT_RULES.replaceAll("{relatorio}", reportPath).replaceAll("{documento}", documentPath(folder));
}

function blockedRule(folder: string) {
  return QA_BLOCKED_RULE.replaceAll("{documento}", documentPath(folder));
}

export function qaReportPath(input: QaReportPathInput) {
  const folder = safeFolder(input.folder);
  validateRound(input.round);
  const segment = folder.split("/").at(-1)!;
  return `${QA_REPORT_DIRECTORY}${input.date.toISOString().slice(0, 10)}-${segment}-rodada-${input.round}.md`;
}

export function qaPlanningPrompt(input: { folder: string }) {
  const document = documentPath(input.folder);
  return `/flow-dev:qa-report docs/qa Planeje um ciclo de QA de branch para as mudanças deste trabalho (commits da branch e mudanças não commitadas), cobrindo cada mudança visível para quem usa o produto. Ao terminar, grave em ${document} a linha "etapa: plano". ${blockedRule(input.folder)}`;
}

export function qaExecutionPrompt(input: { folder: string; round: number; date: Date }) {
  const report = qaReportPath(input);
  return `/flow-dev:qa-execution docs/qa Execute o ciclo de QA que você acabou de planejar. ${reportRules(report, input.folder)} ${blockedRule(input.folder)}`;
}

export function qaRetestPrompt(input: { folder: string; reportPath: string; round: number; date: Date }) {
  validateRound(input.round);
  const reportPath = safeReportPath(input.reportPath);
  return `/flow-dev:qa-execution docs/qa A execução corrigiu os bugs do relatório ${reportPath}. Reteste esses bugs, as jornadas que as correções tocaram e uma jornada vizinha. ${reportRules(qaReportPath(input), input.folder)} ${blockedRule(input.folder)}`;
}

export function qaExecutionInitialPrompt(input: { folder: string; reportPath: string }) {
  const report = safeReportPath(input.reportPath);
  return `Corrija os bugs abertos do relatório de QA ${report}, do maior impacto para o menor, com um teste de regressão por correção (falha antes, passa depois), e rode a suíte automatizada do projeto antes de terminar. Não altere docs/qa/. Não faça commit, push nem PR sem eu pedir. Ao terminar, grave a linha "etapa: qa" em ${documentPath(input.folder)}.`;
}

export function qaExecutionContinuationPrompt(input: { folder: string; reportPath: string }) {
  const report = safeReportPath(input.reportPath);
  return `O QA reprovou de novo em ${report}. Corrija os bugs dele como antes e, ao terminar, grave "etapa: qa" em ${documentPath(input.folder)}.`;
}

export function qaCaveatsPrompt(input: { folder: string; reportPath: string }) {
  const report = safeReportPath(input.reportPath);
  return `Corrija o que depende de código nas ressalvas do relatório de QA ${report} (bugs abertos e "Decisions for a Human" com recomendação), com um teste de regressão por correção, e rode a suíte automatizada do projeto. Não altere docs/qa/. Não faça commit, push nem PR sem eu pedir. Ao terminar, grave "etapa: qa" em ${documentPath(input.folder)}.`;
}

export function qaReplacementPrompt(input: QaPromptCycle & { reportPath: string | null; date: Date }) {
  if (input.role === "qa_plan") return qaPlanningPrompt(input);
  if (input.role === "execute") return qaExecutionInitialPrompt({ folder: input.folder, reportPath: input.reportPath! });
  if (input.round === 1) return qaExecutionPrompt({ folder: input.folder, round: input.round, date: input.date });
  return qaRetestPrompt({ folder: input.folder, reportPath: input.reportPath!, round: input.round, date: input.date });
}
