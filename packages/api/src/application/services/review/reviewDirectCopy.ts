import type { ReviewBasis } from "./reviewBasis";

const STAGE_LINES = `Ao terminar, grave em {documento} a linha "etapa: execute" se o veredito for REPROVADO, "etapa: aprovada" se for APROVADO ou "etapa: ressalvas" se for APROVADO COM RESSALVAS, e a linha "relatorio: " com o caminho do relatório.`;
const CHANGES = "as mudanças deste trabalho (os commits da branch do trabalho e as mudanças não commitadas)";
export const DIRECT_EXECUTION_RULE = "Não altere os critérios.";
export const WITHOUT_CRITERIA_MARK = "Marque o relatório como \"sem critérios\".";

const CONTRACT: Record<Exclude<ReviewBasis, "tasks">, string> = {
  criteria: "a Issue e os critérios aprovados que estão abaixo, além das regras do projeto",
  issue: `a Issue que está abaixo e as regras do projeto, sem critérios aprovados. ${WITHOUT_CRITERIA_MARK}`,
};

export function directReviewInitial(basis: Exclude<ReviewBasis, "tasks">): string {
  return `/flow-dev:spec-conformance Revise ${CHANGES} contra ${CONTRACT[basis]} Salve o relatório em {reportFolder}/ com o próximo número livre. ${STAGE_LINES}`;
}

export function directReviewContinuation(basis: Exclude<ReviewBasis, "tasks">): string {
  return `A execução terminou as correções. Revise de novo ${CHANGES} com a mesma skill, conferindo as correções, o registro de correções ao lado do relatório anterior e tudo o que as correções tocaram, contra ${CONTRACT[basis]} Salve um relatório novo em {reportFolder}/ e atualize {documento} como na primeira vez.`;
}
