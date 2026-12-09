import { agentChoiceLabel } from "./agentChoiceCopy";
import type { FixChoices, ReviewAction, ReviewBatchView } from "./reviewContract";

export const REVIEW_STAGE_LABEL = "Revisão da feature";
export const REVIEW_LOADING = "Carregando a revisão…";
export const REVIEW_LOAD_FAILED = "Não foi possível carregar a revisão agora. Tentaremos de novo.";
export const REVIEW_NOT_STARTED = "A revisão ainda não começou.";
export const REVIEWER_FIELD_LABEL = "Revisão";
export const FIXES_FIELD_LABEL = "Correções";
export const FIX_DEFAULT_LABEL = "Padrão";
export const CHOOSE_BY_TYPE_LABEL = "Escolher por tipo";
export const FOLLOW_DEFAULT_LABEL = "Seguir o padrão";
export const START_REVIEW_LABEL = "Iniciar revisão";
export const REVIEW_ANYWAY_LABEL = "Revisar mesmo assim";
export const START_ANYWAY_LABEL = "Iniciar mesmo assim";
export const STOP_REVIEW_LABEL = "Parar revisão";
export const END_REVIEW_LABEL = "Encerrar revisão";
export const RETRY_REVIEW_LABEL = "Tentar de novo";
export const REVIEW_RETRY_AGENT_HINT = "Troque o agente ou o modelo antes de tentar de novo, se precisar. Se mudar, a etapa começa numa sessão nova.";
export const retryFixFieldLabel = (batch: { number: number | null; label: string } | null) => batch ? `Correção · ${batchName(batch)}` : FIXES_FIELD_LABEL;
export const ACCEPT_CAVEATS_LABEL = "Aceitar ressalvas";
export const ACCEPT_REVIEW_LABEL = "Aceitar revisão";
export const REQUEST_FIX_LABEL = "Pedir correção";
export const REVIEW_CANCEL_LABEL = "Cancelar";
export const REVIEW_APPLYING = "Aplicando…";
export const PARTIAL_MARK = "Parcial";
export const ROUNDS_HEADING = "Rodadas";
export const ROUND_IN_PROGRESS = "Em andamento";
export const REVIEW_CHANGED_MESSAGE = "A revisão mudou. Veja o estado atual.";
export const REVIEW_ACTIVE_MESSAGE = "Já existe uma revisão em andamento neste trabalho.";
export const REVIEW_ACTION_FAILED = "Não foi possível concluir a ação agora. Tente de novo.";
export const REVIEW_START_FAILED = "Não foi possível iniciar a revisão agora. Tente de novo.";
export const STOP_CONFIRM_MESSAGE = "As duas sessões do ciclo serão encerradas. O que elas já mudaram no checkout continua lá. Parar a revisão?";
export const STOP_CONFIRM_LABEL = "Parar a revisão";
export const REPORT_LINK_LABEL = "Abrir relatório";

export const ACTION_LABEL: Record<ReviewAction, string> = { stop: STOP_REVIEW_LABEL, retry: RETRY_REVIEW_LABEL, accept: ACCEPT_CAVEATS_LABEL, fix: REQUEST_FIX_LABEL };
export const VERDICT_LABEL = { approved: "Aprovada", caveats: "Aprovada com ressalvas", rejected: "Reprovada" } as const;

export const missingTasksText = (missing: number, total: number) => `Faltam ${missing} de ${total} tarefas`;
export const partialConfirmText = (missing: number, total: number) => `${missingTasksText(missing, total)}. A revisão sai marcada como parcial e vale só para o que já foi feito. Revisar mesmo assim?`;
export const openSessionsConfirmText = (count: number) => `Há ${count} sessões abertas neste trabalho. A revisão pode ver mudanças que elas ainda estão fazendo. Iniciar mesmo assim?`;

export const REVIEW_AWAITING_ANSWER = "Aguardando sua resposta na conversa";
export const roundPrefix = (round: number) => `Rodada ${round} · `;
export const reviewingWith = (round: number, agent: string) => `${roundPrefix(round)}Revisando com ${agent}`;
export const executingWith = (round: number, agent: string) => `${roundPrefix(round)}Executando com ${agent}`;
export const fixingBatchWith = (round: number, batch: { position: number; total: number; label: string }, agent: string) => `${roundPrefix(round)}Corrigindo lote ${batch.position} de ${batch.total} (${batch.label}) com ${agent}`;
export const fixingWholeReportWith = (round: number, agent: string) => `${roundPrefix(round)}Corrigindo o relatório inteiro com ${agent}`;
export const caveatsHeadline = (round: number) => `Aprovada com ressalvas na rodada ${round}. Aceite as ressalvas ou peça mais uma correção.`;
export const failedRoundHeadline = (round: number) => `Parada por falha na rodada ${round}`;

export const NO_CRITERIA_NOTE = "Sem critérios aprovados neste trabalho.";
export const NO_CRITERIA_CONFIRM_MESSAGE = "Não há critérios aprovados. A revisão confere só a Issue e as regras do projeto, e o relatório sai marcado como sem critérios. Revisar mesmo assim?";
export const reviewsAgainstCriteria = (issueNumber: number, path: string) => `Revisa contra: Issue #${issueNumber} e critérios em ${path}`;
export const reviewsAgainstIssue = (issueNumber: number) => `Revisa contra: Issue #${issueNumber}, sem critérios`;

export const WHOLE_REPORT_BATCH_LABEL = "Relatório inteiro";
export const BATCH_STATE_LABEL: Record<ReviewBatchView["state"], string> = { pending: "Na fila", running: "Executando", failed: "Falhou", done: "Concluído", skipped: "Não executado" };
export const batchesHeading = (round: number) => `Lotes da rodada ${round}`;
export const batchName = (batch: Pick<ReviewBatchView, "number" | "label">) => batch.number === null ? WHOLE_REPORT_BATCH_LABEL : `Lote ${batch.number} · ${batch.label}`;
export const fixesSummary = (fixes: FixChoices) => [`${FIX_DEFAULT_LABEL} ${agentChoiceLabel(fixes.default)}`, ...fixes.byType.map(({ type, choice }) => `${type} ${agentChoiceLabel(choice)}`)].join("; ");
