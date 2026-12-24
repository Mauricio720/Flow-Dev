import { CRITERIA_FENCE } from "./criteriaBlock";
import { FEATURE_TESTS_RULE } from "./featureTestsRule";

export const SKILLS_PLUGIN_NAME = "flow-dev";
export const DIRECT_EXECUTOR_COMMAND = `/${SKILLS_PLUGIN_NAME}:direct-executor`;
export const DIRECT_VERIFICATION_RULE = `${FEATURE_TESTS_RULE} Resuma o que mudou e o que foi verificado. Não faça commit, push nem PR sem eu pedir.`;
const CRITERIA_PATH_TEMPLATE = "docs/specs/<pasta>/criterios.md";
const WAIT_FOR_FLOW_DEV = "Aguarde a resposta do Flow Dev e não implemente antes dela.";

export function criteriaBlockExample(path: string): string {
  return `\`\`\`${CRITERIA_FENCE}\narquivo: ${path}\n\`\`\``;
}

export const CRITERIA_RECORD_INSTRUCTION = `Antes de qualquer outra mudança, grave os critérios de aceite em ${CRITERIA_PATH_TEMPLATE}, em que <pasta> é um único segmento de 1 a 60 caracteres com letras minúsculas, números e hífens. O arquivo tem três seções: "Critérios de aceite", com CA-01, CA-02… verificáveis e ligados a uma parte da Issue; "Testes previstos", um teste por linha com o CA que ele cobre; e "Fora do escopo". Depois de gravar o arquivo, termine sua mensagem com o bloco abaixo. ${WAIT_FOR_FLOW_DEV}

${criteriaBlockExample(CRITERIA_PATH_TEMPLATE)}`;

export const DIRECT_WITHOUT_CRITERIA_INSTRUCTION = `${DIRECT_EXECUTOR_COMMAND} Prepare a implementação da Issue abaixo. ${FEATURE_TESTS_RULE} ${CRITERIA_RECORD_INSTRUCTION}`;

export function directWithCriteriaInstruction(path: string): string {
  return `${DIRECT_EXECUTOR_COMMAND} Implemente a Issue abaixo cumprindo os critérios aprovados em ${path} e os testes previstos nele, sem alterar esse arquivo nem gravar outros critérios. ${DIRECT_VERIFICATION_RULE}`;
}

export function criteriaApprovedMessage(path: string): string {
  return `${DIRECT_EXECUTOR_COMMAND} Os critérios em ${path} foram aprovados. Implemente a Issue desta sessão cumprindo esses critérios e os testes previstos, sem alterar o arquivo. ${DIRECT_VERIFICATION_RULE}`;
}

export function criteriaAdjustMessage(path: string, adjustment: string): string {
  return `A operadora pediu ajuste nos critérios em ${path}:\n\n${adjustment}\n\nAjuste ${path} conforme o pedido, grave o arquivo de novo e termine a mensagem com o bloco abaixo. ${WAIT_FOR_FLOW_DEV}\n\n${criteriaBlockExample(path)}`;
}
