import { FIX_SAFETY_RULE } from "./fixSafetyRule";
import type { ReviewRole } from "./reviewCycleTypes";

const REVIEW_STAGE_NOT_UPDATED = "A sessão de revisão terminou sem atualizar";
const EXECUTE_STAGE_NOT_UPDATED = "A sessão de execução terminou sem atualizar";
const REVIEW_REPORT_NOT_NEW = "O relatório indicado em";
export const SESSION_STEP_INTERRUPTED = "A sessão foi interrompida ou encerrada antes de terminar a etapa.";
export const REVIEW_CLAIM_LOST = "Você não opera mais este trabalho.";
export const REVIEW_PLANNING_NOT_APPROVED = "O planejamento não está mais aprovado.";
export const REVIEW_TASK_SET_UNREADABLE = "O conjunto de tarefas não está legível.";
export const REVIEW_REPORT_NOT_FOUND = "O relatório da rodada não foi encontrado.";
export const PARTIAL_REVIEW_NOTE = "Há tarefas não concluídas: faça a revisão parcial e marque o relatório como parcial.";
export const FIX_EXECUTION_RULES = `Para cada achado, corrija todos os locais listados em "Onde", crie o teste de regressão que ele pede e rode a "Conferência" dele até ela passar. ${FIX_SAFETY_RULE} Registre cada achado em {registro} (crie o arquivo se não existir e acrescente ao que já houver) numa linha da tabela | Achado | Status | Teste de regressão | Conferência |, com o status "corrigido" ou "bloqueado: <motivo>" e o comando da conferência com o resultado. Não termine com um achado sem linha nesse registro. Não altere os relatórios de revisão; altere a spec só para registrar o que um achado pedir.`;
export const REVIEW_INITIAL_PROMPT = `/flow-dev:spec-conformance Revise a feature inteira contra a spec e as tarefas da pasta {pasta}. Salve o relatório em {reportFolder}/ com o próximo número livre e registre a linha na "Revisão final" do _tasks.md. Ao terminar, grave em {documento} a linha "etapa: execute" se o veredito for REPROVADO, "etapa: aprovada" se for APROVADO ou "etapa: ressalvas" se for APROVADO COM RESSALVAS, e a linha "relatorio: " com o caminho do relatório.`;
export const REVIEW_CONTINUATION = "A execução terminou as correções. Revise de novo a feature com a mesma skill, conferindo as correções, o registro de correções ao lado do relatório anterior e tudo o que as correções tocaram. Salve um relatório novo em {reportFolder}/ e atualize {documento} como na primeira vez.";
export const EXECUTE_INITIAL_PROMPT = `Corrija os achados do relatório {caminho}, na ordem do "Prompt de correção" dele, e rode as verificações que ele pede antes de terminar. ${FIX_EXECUTION_RULES} Não faça commit, push nem PR sem eu pedir. Ao terminar, grave a linha "etapa: review" em {documento}.`;
export const EXECUTE_CONTINUATION = `A revisão reprovou de novo em {caminho}. Corrija os achados dele como antes, registrando cada um em {registro}. ${FIX_SAFETY_RULE} Ao terminar, grave "etapa: review" em {documento}.`;
export const CAVEATS_PROMPT = `Corrija os achados do relatório {caminho} que estão no "Prompt de correção" dele, na ordem dele, e rode as verificações que ele pede antes de terminar. ${FIX_EXECUTION_RULES} Não faça commit, push nem PR sem eu pedir. Ao terminar, grave "etapa: review" em {documento}.`;

export function stageNotUpdatedReason(input: { stagePath: string; batch?: { number: number; label: string } }): string;
export function stageNotUpdatedReason(role: ReviewRole, document: string): string;
export function stageNotUpdatedReason(input: ReviewRole | { stagePath: string; batch?: { number: number; label: string } }, document?: string) {
  if (typeof input === "string") return `${input === "review" ? REVIEW_STAGE_NOT_UPDATED : EXECUTE_STAGE_NOT_UPDATED} ${document}.`;
  if (!input.batch) return `${EXECUTE_STAGE_NOT_UPDATED} ${input.stagePath}.`;
  return `A sessão de correção do lote ${input.batch.number} (${input.batch.label}) terminou sem atualizar ${input.stagePath}.`;
}

export function reportNotNewReason(document: string) {
  return `${REVIEW_REPORT_NOT_NEW} ${document} não é novo.`;
}
