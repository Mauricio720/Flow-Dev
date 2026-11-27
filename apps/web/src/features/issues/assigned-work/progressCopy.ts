import type { WorkStage } from "./contract";

export const READER_WAITING_HEADLINE = "Aguardando a pessoa operadora continuar o fluxo.";
export const NOT_PLANNED_HEADLINE = "O planejamento ainda não começou.";
export const SPEC_READY_HEADLINE = "Spec pronta. Gere as tarefas.";
export const TASKS_UNREADABLE_HEADLINE = "Não foi possível ler as tarefas";
export const UPDATED_AT_LABEL = "atualizada em";

export const STAGE_LABEL: Record<WorkStage, string> = { planning: "Planejamento", spec: "Spec", tasks: "Tarefas", execution: "Execução", review: "Revisão" };

export const PLANNING_HEADLINE: Record<string, string> = {
  awaiting: "Peça a análise da próxima etapa",
  in_progress: "O agente de planejamento está analisando a Issue",
  review: "Revise e aprove a rota do planejamento",
  failed: "A análise de planejamento falhou",
  approved: "Rota do planejamento aprovada",
};

export const ROUTE_CHIP_LABEL: Record<string, string> = { direct_execution: "Execução direta", tech_spec: "Tech Spec", prd: "PRD" };

export const tasksDoneHeadline = (completed: number, total: number) => `${completed} de ${total} tarefas concluídas`;
