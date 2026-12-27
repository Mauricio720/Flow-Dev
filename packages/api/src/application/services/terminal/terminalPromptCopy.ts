import type { PlanningComplexity, PlanningRoute } from "../tasks/planningContracts";
import type { RouteSwitchDiscardReason } from "../../terminal/routeSwitch";
import { ROUTE_SWITCH_FENCE } from "./routeSwitchBlock";
import { CRITERIA_RECORD_INSTRUCTION, DIRECT_EXECUTOR_COMMAND, DIRECT_WITHOUT_CRITERIA_INSTRUCTION, SKILLS_PLUGIN_NAME } from "./directPromptCopy";
import { FEATURE_TESTS_RULE, TASKS_WITHOUT_FULL_SUITE_RULE } from "./featureTestsRule";

export { SKILLS_PLUGIN_NAME } from "./directPromptCopy";
const SPEC_INSTRUCTION = `/${SKILLS_PLUGIN_NAME}:spec-writer Escreva a spec da Issue abaixo e pare para minha revisão. Não implemente ainda.

Depois de responder às perguntas e registrar as decisões, aplique esta régua: nada de O QUÊ em aberto sobre fluxo, escopo, permissões, ciclo de vida ou critérios de aceite. O COMO segue os padrões do repositório ou depende apenas de escolhas locais de baixo risco, sem pendência bloqueante. Tamanho, número de arquivos e quantidade de mudanças não determinam a rota. Se nenhuma spec tiver sido escrita e essa régua estiver cumprida, não escreva a spec. Explique em uma ou duas frases por que a implementação é direta e encerre sua mensagem com o bloco abaixo. Aguarde a resposta do Flow Dev e não implemente antes dela. O resumo deve caber em 500 caracteres e os motivos devem ser de 1 a 8 itens, com até 300 caracteres cada.

\`\`\`${ROUTE_SWITCH_FENCE}
rota: execucao_direta
resumo: <resumo da mudança>
- <motivo objetivo>
\`\`\``;

export const ROUTE_INSTRUCTION: Record<PlanningRoute, string> = {
  direct_execution: DIRECT_WITHOUT_CRITERIA_INSTRUCTION,
  tech_spec: SPEC_INSTRUCTION,
  prd: SPEC_INSTRUCTION,
};

export const ROUTE_LABEL: Record<PlanningRoute, string> = { direct_execution: "Execução direta", tech_spec: "Tech Spec", prd: "PRD" };
export const COMPLEXITY_LABEL: Record<PlanningComplexity, string> = { low: "Baixa", medium: "Média", high: "Alta" };
export const ROUTE_SWITCH_CONFIRMED_MESSAGE = `${DIRECT_EXECUTOR_COMMAND} A troca para execução direta foi confirmada. Não escreva spec nem tarefas e use as respostas já dadas como decisões. ${FEATURE_TESTS_RULE} ${CRITERIA_RECORD_INSTRUCTION}`;
export const ROUTE_SWITCH_DECLINED_MESSAGE = "A troca para execução direta foi recusada. Continue com a spec. Só proponha de novo depois de uma nova pergunta respondida.";
export const ROUTE_SWITCHED_SUFFIX = "trocada para Execução direta";

const ROUTE_SWITCH_DISCARD_MESSAGES: Record<RouteSwitchDiscardReason, string> = {
  declined_without_answer: "a troca já foi recusada e não houve resposta nova",
  spec_exists: "já existe spec deste trabalho",
  already_switched: "este trabalho já foi trocado",
  malformed: "o bloco veio fora do formato",
};

export function routeSwitchDiscardMessage(reason: RouteSwitchDiscardReason): string {
  return `A proposta de troca não foi aceita: ${ROUTE_SWITCH_DISCARD_MESSAGES[reason]}. Continue com a spec.`;
}

export const REASONS_HEADING = "Motivos do planejamento:";
export const UNCERTAINTIES_HEADING = "Pendências informadas:";
export const NO_UNCERTAINTIES = "Nenhuma";
export const ATTACHMENTS_HEADING = "Anexos (leia antes de começar):";
export const BODY_TRUNCATION_MARKER = "[corpo cortado — leia a Issue completa no link]";

export const SPEC_TO_TASKS_COMMAND = `/${SKILLS_PLUGIN_NAME}:spec-to-tasks`;
export const GENERATION_REQUEST = "Quebre em tarefas a spec";
const GENERATION_ONLY_RULE = `Ao terminar, não pergunte como continuar nem ofereça implementar: quem implementa são as sessões do plano, abertas pelo Flow Dev. Se eu disser "continue", siga só com a divisão em tarefas.`;
export const GENERATION_REVIEW_NOTE = `Salve os arquivos na pasta dela e pare para minha revisão. Não implemente. ${GENERATION_ONLY_RULE} ${FEATURE_TESTS_RULE} ${TASKS_WITHOUT_FULL_SUITE_RULE}`;
export const EXECUTION_REQUEST = "Implemente, nesta ordem, as tarefas";
export const EXECUTION_RULES = `Siga o "Como executar" do _tasks.md: uma mini-tarefa por vez; marque [x] e atualize o status no arquivo da tarefa e no _tasks.md só depois de rodar o "Pronto quando". ${FEATURE_TESTS_RULE} ${TASKS_WITHOUT_FULL_SUITE_RULE} Trabalhe até concluir todas essas tarefas, sem encerrar a resposta com trabalho pendente nem pedir confirmação para continuar. Pare ao terminar essas tarefas e não comece outras. Não faça commit, push nem PR sem eu pedir.`;
export const CONTINUATION_NOTE = "Uma sessão anterior já trabalhou nessas tarefas e parou antes de terminar. Antes de mudar qualquer coisa, confira o estado atual do worktree (git status e git diff) e o registro de execução de cada tarefa, e continue de onde ela parou, sem refazer o que já está pronto.";
export const ROOT_FOLDER_LOCATION = "na raiz do repositório";
