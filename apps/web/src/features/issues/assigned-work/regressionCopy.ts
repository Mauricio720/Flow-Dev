import type { RegressionCounts, RegressionState } from "./regressionContract";

export const REGRESSION_STATE_LABEL: Record<RegressionState, string> = { reviewing: "Em andamento", executing: "Corrigindo", caveats: "Aguardando você", failed: "Falhou", approved: "Aprovada", accepted: "Aceita", stopped: "Parada" };
export const REGRESSION_NOT_STARTED = "Não iniciada";

export const REGRESSION_STAGE_LABEL = "Regressão do trabalho";
export const REGRESSION_LOADING = "Carregando a Regressão…";
export const REGRESSION_LOAD_FAILED = "Não foi possível carregar a Regressão agora. Tentaremos de novo.";
export const REGRESSION_CONTENT_FAILED = "Não foi possível carregar este conteúdo agora.";
export const REGRESSION_START_FAILED = "Não foi possível iniciar a Regressão agora. Tente de novo.";
export const REGRESSION_ACTION_FAILED = "Não foi possível concluir a ação agora. Tente de novo.";
export const REGRESSION_CHANGED_MESSAGE = "A Regressão mudou. Veja o estado atual.";

export const REGRESSION_RUNNER_FIELD_LABEL = "Regressão";
export const REGRESSION_EXECUTOR_FIELD_LABEL = "Correção";
export const REGRESSION_START_DIALOG_TITLE = "Iniciar a Regressão";
export const REGRESSION_CANCEL_LABEL = "Cancelar";
export const REGRESSION_START_ANYWAY_LABEL = "Iniciar mesmo assim";
export const REGRESSION_RETRY_HINT = "Troque o agente ou o modelo antes de tentar de novo, se precisar. Quem mudar começa numa sessão nova.";

export const REGRESSION_ACTION_LABEL = {
  start: "Iniciar",
  rerun: "Rodar de novo",
  fix: "Corrigir",
  accept: "Aceitar",
  retry: "Tentar de novo",
  accept_without_result: "Aceitar sem resultado",
  accept_changes: "Aceitar mudanças",
  stop: "Parar",
} as const;

export const REGRESSION_CONFIRM = {
  accept: { message: "A publicação fica liberada com as quebras que continuam no código. Aceitar as quebras?", label: "Aceitar quebras" },
  accept_without_result: { message: "A Regressão não chegou a um resultado: não se sabe se há quebras. Aceitar sem resultado e liberar a publicação?", label: "Aceitar sem resultado" },
  accept_changes: { message: "O código mudou depois da Regressão e essas mudanças não foram testadas. Aceitar as mudanças e liberar a publicação?", label: "Aceitar mudanças" },
  stop: { message: "As sessões da Regressão serão encerradas. O que elas já mudaram no checkout continua lá. Parar a Regressão?", label: "Parar a Regressão" },
} as const;

export const regressionOpenSessionsConfirmText = (count: number) => `Há ${count} ${count === 1 ? "sessão aberta" : "sessões abertas"} neste trabalho. A Regressão pode ver mudanças que ${count === 1 ? "ela" : "elas"} ainda está${count === 1 ? "" : "o"} fazendo. Iniciar mesmo assim?`;

export const REGRESSION_AWAITING_ANSWER = "Sessão aguardando sua resposta";
export const REGRESSION_APPLYING = "Aplicando…";
export const REGRESSION_ROUNDS_HEADING = "Rodadas";
export const REGRESSION_NO_ROUNDS = "Nenhuma rodada ainda.";
export const REGRESSION_ROUND_IN_PROGRESS = "Em andamento";
export const REGRESSION_ROUND_NO_RESULT = "Sem resultado";
export const REGRESSION_VERDICT_LABEL = { approved: "Aprovada", caveats: "Com quebras", rejected: "Reprovada" } as const;
export const REGRESSION_REPORT_HEADING = "Relatório";
export const REGRESSION_REPORT_LOADING = "Carregando o relatório…";
export const REGRESSION_REPORT_UNAVAILABLE = "O relatório desta rodada não está disponível.";
export const REGRESSION_FAILURE_HEADING = "Motivo da falha";

export const regressionRoundLabel = (round: number) => `Rodada ${round}`;
export const regressionAcceptedBy = (name: string, moment: string) => `Aceita por ${name} em ${moment}`;
export const regressionStoppedDetail = (round: number) => `Parada na rodada ${round}`;

const counted = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

export function regressionCountsText({ feature, base, unstable }: RegressionCounts) {
  return [counted(feature, "quebra da feature", "quebras da feature"), counted(base, "já falhava na base", "já falhavam na base"), counted(unstable, "instável", "instáveis")].join(" · ");
}
