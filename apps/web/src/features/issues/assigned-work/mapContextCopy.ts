export const CONTEXT_TITLE = "Contexto enviado";
export const CONTEXT_LOADING = "Carregando o contexto enviado";
export const CONTEXT_FAILED = "Não foi possível carregar o contexto enviado.";
export const CONTEXT_EMPTY = "Nenhum contexto do mapa foi enviado ainda.";
export const CONTEXT_OPEN = "Ver texto";
export const CONTEXT_CLOSE = "Fechar texto";
export const CONTEXT_TEXT_LOADING = "Carregando o texto";
export const CONTEXT_TEXT_FAILED = "Não foi possível carregar o texto.";
export const contextVersionTitle = (number: number) => `Versão ${number}`;
export const missingGuideText = (paths: string[]) => `não encontrado nesta pasta: ${paths.map(guideName).join(", ")}`;

const PURPOSE_LABELS: Record<string, string> = { planning: "Planejamento", spec: "Especificação", direct_execution: "Execução direta", generate_tasks: "Geração de tarefas", plan_item: "Execução do plano", review: "Revisão", review_execute: "Correções da revisão", execution_review: "Revisão da execução", qa: "QA", qa_execute: "Correções do QA", regression: "Regressão", regression_execute: "Correções da Regressão" };

export const purposeLabel = (purpose: string) => PURPOSE_LABELS[purpose] ?? "Sessão";

function guideName(path: string) {
  const parts = path.split("/");
  const file = parts.at(-1)!;
  return file === "SKILL.md" || file === "spec.md" ? parts.at(-2) ?? file : file.replace(/\.md$/, "");
}
