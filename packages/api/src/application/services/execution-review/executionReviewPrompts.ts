import { EXECUTION_REVIEW_FENCE, type RefusalReason } from "./executionReviewBlock";
import { FEATURE_TESTS_RULE } from "../terminal/featureTestsRule";

export type ReviewRequestInput = { criteriaPath: string; criteriaVersion: number; criteriaContent: string; round: number; reportPath: string };
export type FixRequestInput = { round: number; reportPath: string; guidance?: string };

const FIRST_ROUND = 1;
const GUIDANCE_TITLE = "Orientação da operadora";
export const REVIEW_E2E_RULE = [
  "Economize nos e2e:",
  "- Não rode de novo um e2e que já passou nesta sessão se nenhum código do fluxo dele mudou depois; cite aquela execução como evidência.",
  "- Rode os e2e que faltam em um só comando, com todos os arquivos juntos, e não rode outros testes, typecheck nem lint ao mesmo tempo.",
  "- Se um e2e falhar, rode só ele mais uma vez, sozinho. Se passar, anote no relatório como instável e siga. Se falhar de novo, investigue se a causa é a mudança, sem montar outra cópia do repositório para comparar. Se nada na mudança explicar a falha, registre-a no relatório com a evidência, para a operadora decidir: a etapa de Regressão não roda e2e.",
  "- Uma falha já classificada nesta sessão ou no relatório da rodada anterior mantém a classificação enquanto o código do fluxo dela não mudar.",
].join("\n");
const REFUSAL_REASONS: Record<RefusalReason, string> = {
  block_format: "o bloco veio fora do formato",
  path_outside: "o relatório precisa ficar na pasta dos critérios, com o nome revisao.md",
  missing_file: "o arquivo do relatório não existe",
  repeated_version: "o relatório não mudou desde a rodada anterior; grave uma versão nova",
  unreadable_verdict: "não consegui ler o veredito; use a linha `veredito:` e a tabela de critérios",
};

function reportFormat(reportPath: string): string {
  return [
    `Grave o relatório em \`${reportPath}\` com a linha \`veredito: aprovada\`, \`veredito: pendente\` ou \`veredito: bloqueada\` e uma tabela \`| Critério | Situação | Evidência ou motivo |\` com uma linha por critério, como \`| CA-01 | cumprido | src/login.ts:12 |\`.`,
    "Situação: cumprido (o código atende), pendente (dá para corrigir com código) ou bloqueado (exige decisão, ambiente ou mudança de critério). Traga a evidência (arquivo, teste ou comando) ou o motivo.",
    `Termine a mensagem com o bloco:\n\`\`\`${EXECUTION_REVIEW_FENCE}\narquivo: ${reportPath}\n\`\`\``,
  ].join("\n");
}

export function reviewRequestPrompt(input: ReviewRequestInput): string {
  const lines = [
    `Revise a execução deste trabalho. Compare as mudanças (commits da branch e mudanças não commitadas) só com os critérios aprovados em \`${input.criteriaPath}\` (versão ${input.criteriaVersion}, conteúdo abaixo). Limites: não confira regras do projeto, não corrija nada e não altere os critérios.`,
    reportFormat(input.reportPath),
  ];
  if (input.round > FIRST_ROUND) lines.push(`Confira as correções da rodada anterior em \`${input.reportPath}\`.`);
  lines.push(`Critérios aprovados:\n${input.criteriaContent}`);
  lines.push(FEATURE_TESTS_RULE, REVIEW_E2E_RULE);
  return lines.join("\n\n");
}

export function fixRequestPrompt(input: FixRequestInput): string {
  const request = `A revisão da rodada ${input.round} marcou pendências em \`${input.reportPath}\`. Corrija os critérios pendentes sem alterar os critérios nem o relatório, rode as verificações e resuma o que mudou.`;
  const prompt = input.guidance ? `${GUIDANCE_TITLE}:\n${input.guidance}\n\n${request}` : request;
  return `${prompt} ${FEATURE_TESTS_RULE}`;
}

export function refusalPrompt(reason: RefusalReason): string {
  return `O relatório não foi aceito: ${REFUSAL_REASONS[reason]}. Corrija e termine a mensagem com o bloco de novo.`;
}
