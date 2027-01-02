import type { ExecutionSession } from "./executionContract";
import { routeTrail } from "./routeSwitchCopy";

export const SESSION_DIALOG_TITLE = "Terminal";
export const SESSION_DIALOG_TABS_LABEL = "Sessões do trabalho";
export const SESSION_DIALOG_CLOSE_LABEL = "Voltar ao trabalho";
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
  regression: "Regressão",
  regression_execute: "Correção da Regressão",
  map_reconciliation: "Atualização do mapa",
  manual_test: "Instruções de teste manual",
  execution_review: "Revisão da execução",
};

const WHOLE_REPORT_FIX_LABEL = "(padrão)";
const WHOLE_REPORT_FIX_NAME = "padrão";

const fixLabelName = (label: string) => label === WHOLE_REPORT_FIX_LABEL ? WHOLE_REPORT_FIX_NAME : label;

export function sessionPurposeTitle(session: ExecutionSession) {
  if (session.purpose === "route") return routeTrail(session.route, session.switchedTo);
  if (session.fixLabel) return `${PURPOSE_LABEL[session.purpose]} · ${fixLabelName(session.fixLabel)}`;
  return PURPOSE_LABEL[session.purpose];
}
