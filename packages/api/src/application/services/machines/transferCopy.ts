export const SESSION_BLOCKER_LABEL: Record<string, string> = {
  opening: "Sessão abrindo",
  running: "Sessão rodando",
  asking: "Sessão com pergunta aberta",
  waiting: "Sessão parada à espera da pessoa",
  unconfirmed: "Sessão sem confirmação",
  interrupted: "Sessão interrompida com mensagem na fila",
};

export const CYCLE_BLOCKER_LABEL: Record<string, string> = { review: "Revisão em andamento", qa: "QA em andamento", regression: "Regressão em andamento" };
export const GUIDE_BLOCKER_LABEL: Record<string, string> = { queued: "Guia de teste manual na fila", generating: "Guia de teste manual sendo gerado" };
export const PLAN_BLOCKER_LABEL = "Plano em execução";
export const PUBLICATION_BLOCKER_LABEL = "Publicação em andamento";
export const AUTOMATION_BLOCKER_LABEL = "Automação em andamento";

export function transferReason(name: string) {
  return `O trabalho foi trazido para ${name}.`;
}

export function transferNote(name: string) {
  return `${transferReason(name)} Esta sessão foi encerrada.`;
}
