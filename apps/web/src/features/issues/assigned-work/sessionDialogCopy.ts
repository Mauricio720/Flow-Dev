import type { ExecutionSession } from "./executionContract";
import { routeTrail } from "./routeSwitchCopy";

export const SESSION_DIALOG_TITLE = "Terminal";
export const SESSION_DIALOG_TABS_LABEL = "Sessões do trabalho";
export const SESSION_DIALOG_CLOSE_LABEL = "Fechar";
export const SESSION_DIALOG_LOADING = "Carregando a sessão…";
export const VIEW_TERMINAL_LABEL = "Ver terminal";

const PURPOSE_LABEL: Record<Exclude<ExecutionSession["purpose"], "route">, string> = {
  generate_tasks: "Geração das tarefas",
  plan_item: "Sessão do plano",
  review: "Revisão",
  review_execute: "Correção da revisão",
  publish: "Publicação",
  qa: "QA",
  qa_execute: "Correção do QA",
};

export function sessionPurposeTitle(session: ExecutionSession) {
  if (session.purpose === "route") return routeTrail(session.route, session.switchedTo);
  return PURPOSE_LABEL[session.purpose];
}
