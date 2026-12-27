import { READER_TAB_STATE_LABELS, STAGE_TAB_STATE_LABELS, type StageTabState } from "./stageTabs";
import type { StageBarContent } from "./stageBarContract";

export const STAGE_BAR_LABEL = "Estado e ações da etapa";
export const AWAITING_SESSION_HEADLINE = "Sessão aguardando sua resposta";
export const AWAITING_OPERATOR_HEADLINE = "Aguardando a pessoa operadora";

export function awaitingSessionBar(reader: boolean): { headline: string } {
  return { headline: reader ? AWAITING_OPERATOR_HEADLINE : AWAITING_SESSION_HEADLINE };
}

export function stateBar(state: StageTabState, reader: boolean): StageBarContent {
  const labels = reader ? READER_TAB_STATE_LABELS : STAGE_TAB_STATE_LABELS;
  return { headline: labels[state] };
}

export const SUB_TAB_LABELS = {
  decision: "Decisão",
  timeline: "Linha do tempo",
  tasks: "Tarefas",
  plan: "Plano de execução",
  progress: "Andamento",
  rounds: "Rodadas",
  qaPlan: "Plano de QA",
  bugs: "Bugs",
} as const;

export const PLANNING_BAR_COPY = {
  approved: "Aprovado",
  chooseWorktree: "Escolha onde trabalhar antes de iniciar",
  startBlocked: "Salve onde trabalhar na sub-aba Decisão.",
  unknown: "Estado desconhecido",
  subTabsLabel: "Seções do Planejamento",
} as const;

export const SPEC_BAR_COPY = { captured: "Spec capturada" } as const;
export const TASKS_BAR_COPY = { subTabsLabel: "Seções de Tarefas" } as const;
export const REVIEW_BAR_COPY = { subTabsLabel: "Seções da Revisão", noRounds: "Nenhuma rodada ainda.", noProgressTitle: "A revisão ainda não começou", noProgressHint: "O andamento e os lotes de correção aparecem aqui quando a primeira rodada começar." } as const;
export const QA_BAR_COPY = { subTabsLabel: "Seções do QA", noRounds: "Nenhuma rodada ainda.", noPlan: "Nenhum plano ainda." } as const;
