import { TaskError } from "../../tasks/taskErrors";
import { requireRelativePath } from "../../terminal/taskPlanPrompts";
import { qaStageDocumentPath } from "./qaStageDocumentPath";
import { FIX_SAFETY_RULE } from "../fixSafetyRule";
import { FEATURE_TESTS_RULE } from "../../terminal/featureTestsRule";

const QA_REPORT_DIRECTORY = "docs/qa/reports/";
const QA_REPORT_PROMPT_RULES = "Suba o app conforme docs/qa/README.md e derrube-o ao terminar. Não corrija nada: pule o Passo 7 e registre cada achado no registro de bugs, porque outra sessão corrige. Faça o relatório começar, logo depois do título, com \"## Resumo\" e 2 a 5 frases em português simples sobre o que foi testado, o que funcionou e o que falhou; em seguida, inclua \"## O que depende de você\" com as verificações e decisões exclusivas da pessoa operadora, ou \"Nada.\". Salve o relatório em {relatorio} e insira cada captura citada com a sintaxe de imagem do Markdown, com o caminho relativo ao relatório. Preserve os rótulos do modelo em cada documento de bug e insira cada captura na seção de evidências com sintaxe de imagem do Markdown e caminho relativo ao documento do bug. Verificações que só uma pessoa pode fazer, como contas reais de serviços externos, e decisões de produto vão em \"O que depende de você\" e não são bugs. Uma falha da suíte automatizada que também acontece na branch base é preexistente: cite-a no relatório e não a conte como bug. Em cada documento de bug, deixe os passos de reprodução e o resultado esperado que provam a correção. Ao terminar, grave em {documento} a linha \"relatorio: \" com o caminho do relatório e a etapa pelos bugs abertos desta rodada: \"etapa: execute\" se algum for Blocks-Completion, Data-Loss ou Trust-Damage, \"etapa: ressalvas\" se forem só Friction ou Cosmetic e \"etapa: aprovada\" se não houver bug aberto, mesmo com itens em \"O que depende de você\".";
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
  return `${QA_REPORT_PROMPT_RULES.replaceAll("{relatorio}", reportPath).replaceAll("{documento}", documentPath(folder))} ${FEATURE_TESTS_RULE}`;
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
  return `/flow-dev:qa-report docs/qa Planeje um ciclo de QA limitado aos comportamentos que este trabalho criou ou alterou. Não inclua jornadas vizinhas nem reabra cenários cujo resultado esperado não mudou. Ao terminar, grave em ${document} a linha "etapa: plano". ${FEATURE_TESTS_RULE} ${blockedRule(input.folder)}`;
}

export function qaExecutionPrompt(input: { folder: string; round: number; date: Date }) {
  const report = qaReportPath(input);
  return `/flow-dev:qa-execution docs/qa Execute o ciclo de QA que você acabou de planejar. ${reportRules(report, input.folder)} ${blockedRule(input.folder)}`;
}

export function qaRetestPrompt(input: { folder: string; reportPath: string; round: number; date: Date }) {
  validateRound(input.round);
  const reportPath = safeReportPath(input.reportPath);
  return `/flow-dev:qa-execution docs/qa A execução corrigiu os bugs do relatório ${reportPath}. Reteste esses bugs e as jornadas que as correções tocaram. Um problema novo fora dessas jornadas só vira bug se for Blocks-Completion ou Data-Loss; os demais vão para a seção "Fora desta rodada" do relatório, sem bug no registro. ${reportRules(qaReportPath(input), input.folder)} ${blockedRule(input.folder)}`;
}

export function qaExecutionInitialPrompt(input: { folder: string; reportPath: string }) {
  const report = safeReportPath(input.reportPath);
  return `Corrija os bugs abertos do relatório de QA ${report}, do maior impacto para o menor, com um teste de regressão por correção (falha antes, passa depois). Corrija cada bug em todas as telas e caminhos que o documento dele cita e confira pelos passos de reprodução dele que o resultado esperado aparece; não termine com um bug aberto sem dizer na sua resposta final por que ele não foi corrigido. ${FIX_SAFETY_RULE} ${FEATURE_TESTS_RULE} Não altere docs/qa/. Não faça commit, push nem PR sem eu pedir. Ao terminar, grave a linha "etapa: qa" em ${documentPath(input.folder)}.`;
}

export function qaExecutionContinuationPrompt(input: { folder: string; reportPath: string }) {
  const report = safeReportPath(input.reportPath);
  return `O QA reprovou de novo em ${report}. Corrija os bugs dele como antes. ${FIX_SAFETY_RULE} ${FEATURE_TESTS_RULE} Ao terminar, grave "etapa: qa" em ${documentPath(input.folder)}.`;
}

export function qaCaveatsPrompt(input: { folder: string; reportPath: string }) {
  const report = safeReportPath(input.reportPath);
  return `Corrija o que depende de código nas ressalvas do relatório de QA ${report} (os bugs abertos, conferidos pelos passos de reprodução de cada um), com um teste de regressão por correção. ${FIX_SAFETY_RULE} ${FEATURE_TESTS_RULE} Não altere docs/qa/. Não faça commit, push nem PR sem eu pedir. Ao terminar, grave "etapa: qa" em ${documentPath(input.folder)}.`;
}

export function qaReplacementPrompt(input: QaPromptCycle & { reportPath: string | null; date: Date }) {
  if (input.role === "qa_plan") return qaPlanningPrompt(input);
  if (input.role === "execute") return qaExecutionInitialPrompt({ folder: input.folder, reportPath: input.reportPath! });
  if (input.round === 1) return qaExecutionPrompt({ folder: input.folder, round: input.round, date: input.date });
  return qaRetestPrompt({ folder: input.folder, reportPath: input.reportPath!, round: input.round, date: input.date });
}
