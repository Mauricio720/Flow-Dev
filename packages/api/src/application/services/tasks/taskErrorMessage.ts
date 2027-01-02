import type { TaskError } from "./taskErrors";
import { terminalMessage } from "../terminal/terminalErrorCatalog";
import { sessionMessage } from "../terminal/sessionErrorCatalog";
import { planMessage } from "../tasks-set/planErrorCatalog";
import { WORK_CLOSED_MESSAGE, worktreeMessage } from "../worktrees/worktreeErrorCatalog";
import { machineMessage } from "../machines/machineErrorCatalog";
import { automationMessage } from "../automation/automationErrorCatalog";

const DIRECT_REVIEWS_IN_EXECUTION_MESSAGE = "A rota direta revisa na própria execução.";
const REGRESSION_BLOCK_MESSAGE: Record<string, string> = {
  regression_pending: "Publique depois da Regressão aprovada ou aceita",
  regression_stale: "O código mudou depois da Regressão. Rode de novo ou aceite as mudanças.",
  regression_unknown: "Não foi possível conferir se o código mudou",
};
const MAP_BLOCK_MESSAGE: Record<string, string> = {
  map_preparing: "A proposta de atualização do mapa ainda está sendo preparada.",
  map_pending: "Falta reconciliar o mapa antes de publicar.",
  map_failed: "A proposta de atualização do mapa falhou. Tente de novo ou decida os alvos.",
};
const EXECUTION_REVIEW_PENDING_MESSAGE = "Publique depois da revisão da execução aprovada ou das pendências aceitas.";

export function taskErrorMessage(reason: TaskError["reason"], fieldErrors?: Record<string, string>) {
  const terminal = terminalMessage(reason, fieldErrors) ?? sessionMessage(reason) ?? planMessage(reason, fieldErrors) ?? worktreeMessage(reason, fieldErrors) ?? machineMessage(reason, fieldErrors) ?? automationMessage(reason, fieldErrors);
  if (terminal) return terminal;
  if (reason === "review_cycle_active") return "Já existe uma revisão em andamento neste trabalho.";
  if (reason === "review_cycle_changed") return "A revisão mudou. Veja o estado atual.";
  if (reason === "review_tasks_incomplete") return `Faltam ${fieldErrors?.count ?? "0"} de ${fieldErrors?.total ?? "0"} tarefas`;
  if (reason === "review_sessions_open") return `Há ${fieldErrors?.count ?? "0"} sessões abertas neste trabalho. A revisão pode ver mudanças que elas ainda estão fazendo. Iniciar mesmo assim?`;
  if (reason === "review_criteria_missing") return "Sem critérios aprovados neste trabalho.";
  if (reason === "review_direct_in_execution") return DIRECT_REVIEWS_IN_EXECUTION_MESSAGE;
  if (reason === "review_action_invalid") return "Esta ação não está disponível para o estado atual da revisão.";
  if (reason === "qa_gate_closed") return "A revisão deste trabalho não está aprovada.";
  if (reason === "qa_cycle_active") return "Há um QA em andamento neste trabalho.";
  if (reason === "qa_cycle_changed") return "O QA mudou. Veja o estado atual.";
  if (reason === "qa_sessions_open") return `Há ${fieldErrors?.count ?? "0"} sessões abertas neste trabalho. O QA pode ver mudanças que elas ainda estão fazendo. Iniciar mesmo assim?`;
  if (reason === "regression_gate_closed") return "A revisão deste trabalho não está aprovada.";
  if (reason === "regression_cycle_active") return "Há uma Regressão em andamento neste trabalho.";
  if (reason === "regression_cycle_changed") return "A Regressão mudou. Veja o estado atual.";
  if (reason === "publication_unavailable") return publicationBlockMessage(fieldErrors?.blockReason);
  if (reason === "publication_base_invalid") return fieldErrors?.baseBranch ?? "A base do PR é inválida.";
  if (reason === "publication_base_conflict") return `A base conflita com o trabalho nos arquivos:\n${fieldErrors?.files ?? ""}`;
  if (reason === "publication_base_unavailable") return "Não foi possível conferir a base. Tente de novo.";
  if (reason === "publication_folder_busy") return "Há uma sessão ativa nesta pasta; encerre-a antes de publicar";
  if (reason === "publication_branch_exists") return "A branch flow/issue já existe. Troque para ela ou remova a branch antes de publicar.";
  if (reason === "publication_branch_failed") return "Não foi possível criar a branch de publicação. Confira o clone e tente de novo.";
  if (reason === "publication_origin_unrecorded") return "A branch de publicação foi criada, mas não foi possível registrar sua origem. Registre a origem no Git antes de publicar novamente.";
  if (reason === "session_required") return "Sessão necessária";
  if (reason === "map_target_required") return "Adicione pelo menos um alvo no mapa.";
  if (reason === "map_target_removed") return fieldErrors?.mapTargets?.replace(/^map_target_removed:/, "Alvos removidos do mapa: ") ?? "Troque ou remova os alvos que saíram do mapa.";
  if (reason === "map_target_invalid") return "Um alvo no mapa não é válido. Confira os itens selecionados.";
  if (reason === "map_entity_refused") return "O mapa não aceitou a nova entidade.";
  if (reason === "map_link_last") return "Adicione outro alvo antes de remover o último vínculo.";
  if (reason === "map_link_conflict") return "Este vínculo mudou. Confira o valor atual e tente novamente.";
  if (reason === "map_guide_invalid") return "Esta ligação não está disponível no catálogo atual.";
  if (reason === "map_decision_conflict") return "A proposta mudou. Confira o estado atual antes de decidir.";
  if (reason === "map_proposal_outdated") return "A proposta está desatualizada. Gere uma nova proposta antes de continuar.";
  if (reason === "map_reconciliation_incomplete") return "Decida todos os alvos antes de concluir a atualização do mapa.";
  if (reason === "author_required") return "Somente a pessoa autora pode alterar esta tarefa";
  if (reason === "task_unavailable" || reason === "project_unavailable") return "Tarefa indisponível";
  if (reason === "artifact_unavailable") return "Artefato indisponível";
  return "Não foi possível concluir a operação da tarefa";
}

function publicationBlockMessage(reason?: string) {
  if (reason === "work_closed") return WORK_CLOSED_MESSAGE;
  if (reason === "publishing") return "Já existe uma publicação em andamento neste trabalho.";
  if (reason === "session_busy") return "Encerre as sessões do trabalho antes de publicar.";
  if (reason === "execution_review_pending") return EXECUTION_REVIEW_PENDING_MESSAGE;
  if (reason && REGRESSION_BLOCK_MESSAGE[reason]) return REGRESSION_BLOCK_MESSAGE[reason];
  if (reason && MAP_BLOCK_MESSAGE[reason]) return MAP_BLOCK_MESSAGE[reason];
  if (reason === "no_issue") return "A publicação exige uma Issue associada ao trabalho.";
  return "A publicação exige uma revisão aprovada ou ressalvas aceitas.";
}
