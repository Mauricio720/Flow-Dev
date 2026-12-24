export const QA_STAGE_LABEL = "QA da feature";
export const QA_LOADING = "Carregando o QA…";
export const QA_LOAD_FAILED = "Não foi possível carregar o QA agora. Tentaremos de novo.";
export const QA_CONTENT_FAILED = "Não foi possível carregar este conteúdo agora.";
export const QA_START_FAILED = "Não foi possível iniciar o QA agora. Tente de novo.";
export const QA_ACTION_FAILED = "Não foi possível concluir a ação agora. Tente de novo.";
export const QA_CHANGED_MESSAGE = "O QA mudou. Veja o estado atual.";
export const QA_ACTIVE_MESSAGE = "Há um QA em andamento neste trabalho.";
export const QA_REVIEW_ACTIVE_MESSAGE = "Há uma revisão em andamento neste trabalho.";
export const QA_REGRESSION_ACTIVE_MESSAGE = "Há uma Regressão em andamento neste trabalho.";
export const QA_GATE_CLOSED_MESSAGE = "A revisão deste trabalho não está aprovada.";

export const QA_FIELD_LABEL = "QA";
export const QA_EXECUTOR_FIELD_LABEL = "Execução";
export const START_QA_LABEL = "Iniciar QA";
export const QA_START_ANYWAY_LABEL = "Iniciar mesmo assim";
export const QA_CANCEL_LABEL = "Cancelar";
export const QA_GATE_WAITING = "Libera quando a revisão estiver aprovada.";
export const QA_STOP_CONFIRM_MESSAGE = "As duas sessões do ciclo serão encerradas. O que elas já mudaram no checkout continua lá. Parar o QA?";
export const QA_STOP_CONFIRM_LABEL = "Parar o QA";

export const qaOpenSessionsConfirmText = (count: number) => `Há ${count} sessões abertas neste trabalho. O QA pode ver mudanças que elas ainda estão fazendo. Iniciar mesmo assim?`;

export const QA_NOT_STARTED = "O QA ainda não começou.";
export const QA_AWAITING_ANSWER = "Aguardando sua resposta na conversa";
export const QA_AWAITING_OPERATOR = "Aguardando a pessoa operadora";
export const QA_APPLYING = "Aplicando…";
export const STOP_QA_LABEL = "Parar QA";
export const END_QA_LABEL = "Encerrar QA";
export const QA_RETRY_LABEL = "Tentar de novo";
export const QA_RETRY_AGENTS_HINT = "Troque o agente ou o modelo antes de tentar de novo, se precisar. Quem mudar começa numa sessão nova.";
export const QA_ACCEPT_LABEL = "Aceitar ressalvas";
export const QA_FIX_LABEL = "Pedir correção";

const roundPrefix = (round: number) => `Rodada ${round} · `;
export const qaPlanningWith = (round: number, agent: string) => `${roundPrefix(round)}Planejando com ${agent}`;
export const qaTestingWith = (round: number, agent: string) => `${roundPrefix(round)}Testando com ${agent}`;
export const qaExecutingWith = (round: number, agent: string) => `${roundPrefix(round)}Executando com ${agent}`;
export const qaAwaiting = (round: number, text: string) => `${roundPrefix(round)}${text}`;
export const qaApprovedHeadline = (round: number) => `Aprovado na rodada ${round}`;
export const qaCaveatsHeadline = (round: number) => `Aprovado com ressalvas na rodada ${round}. Aceite as ressalvas ou peça mais uma correção.`;
export const qaAcceptedHeadline = (round: number) => `Ressalvas aceitas na rodada ${round}`;
export const qaStoppedByYouHeadline = (round: number) => `Parado por você na rodada ${round}`;
export const qaStoppedHeadline = (round: number, reason: string) => `Parado na rodada ${round}: ${reason}`;
export const qaFailedHeadline = (round: number, reason: string | null) => `Parado por falha na rodada ${round}: ${reason}`;

export const QA_ROUNDS_HEADING = "Rodadas";
export const QA_ROUND_IN_PROGRESS = "Em andamento";
export const QA_REPORT_HEADING = "Relatório";
export const QA_REPORT_LOADING = "Carregando o relatório…";
export const QA_PLAN_HEADING = "Plano";
export const QA_PLAN_LOADING = "Carregando o plano…";
export const QA_PLAN_EMPTY = "Este ciclo reaproveitou o plano existente: nenhum documento de plano foi gravado.";
export const QA_PLAN_GROUP_LABEL = { journeys: "Jornadas", charters: "Roteiros", scenarios: "Cenários", other: "Outros" } as const;

export const qaRoundLabel = (round: number) => `Rodada ${round}`;
export const qaReportTooLarge = (path: string) => `O relatório passou de 1 MB e não pode ser exibido aqui. Ele está em ${path}.`;
export const qaReportMissing = (path: string) => `O relatório não está disponível. Ele deveria estar em ${path}.`;

export const QA_SUMMARY_HEADING = "Resumo";
export const QA_OPERATOR_ACTIONS_HEADING = "O que depende de você";
export const QA_NO_ROUND_BUGS = "Nenhum bug nesta rodada.";
export const QA_FULL_REPORT_LABEL = "Ver relatório completo";

export const QA_BUGS_HEADING = "Bugs";
export const QA_BUGS_LOADING = "Carregando os bugs…";
export const QA_NO_BUGS_YET = "Nenhum bug ainda.";
export const QA_NO_CYCLE_BUGS = "Nenhum bug encontrado neste ciclo.";
export const QA_BUG_UNAVAILABLE = "Detalhes indisponíveis: o documento deste bug não foi capturado.";
export const QA_BUG_PERSONA_LABEL = "Persona";
export const QA_BUG_STEP_LABEL = "Passo da jornada";
export const QA_BUG_PART_LABEL = { summary: "O que aconteceu", reproduction: "Como reproduzir", expected: "Esperado", actual: "Obtido", captures: "Capturas" } as const;
export const QA_NO_CAPTURES = "Sem capturas.";
export const QA_CAPTURE_CLOSE_LABEL = "Fechar";

export const qaBugCaptureCaption = (position: number) => `Captura ${position}`;
export const qaEnlargeCaptureLabel = (caption: string) => `Ampliar captura: ${caption}`;

export const qaBugRounds = (found: number, last: number) => (found === last ? `Achado na rodada ${found}` : `Achado na rodada ${found} · atualizado na rodada ${last}`);
export const qaRoundBugsTotal = (total: number, open: number) => `${total} ${total === 1 ? "bug" : "bugs"} nesta rodada · ${open} ${open === 1 ? "aberto" : "abertos"}`;
