import type { ScenarioData, Unit } from "./experienceContract";

export const BASIS_LABEL: Record<Unit["basis"], string> = { explicit: "Na fonte", interpretation: "Interpretação", inference: "Inferência", hypothetical: "Exemplo hipotético", undefined: "Não definido" };
export const FORCE_LABEL: Record<NonNullable<Unit["force"]>, string> = { obligation: "Obrigação", prohibition: "Proibição", recommendation: "Recomendação", restriction: "Restrição" };
export const VERDICT_LABEL: Record<ScenarioData["verdict"], string> = { right: "Certo", wrong: "Errado", neutral: "Cenário" };
export const VIEW_SOURCE = "Ver na fonte";
export const CONDITIONS_LABEL = "Quando";
export const EXCEPTIONS_LABEL = "Exceto";
export const UNITS_LABEL = "Afirmações";
export const OVERVIEW_LABEL = "Visão rápida";
export const SIMULATION_NOTICE = "Nada é executado";
export const SIMULATION_RESULT_LABEL = "Consequência";
export const FLOW_STEPS_LABEL = "Passos do fluxo";
export const FLOW_HINT = "Selecione um passo para ver entradas, saídas e desvios.";
export const FLOW_INPUTS = "Entradas";
export const FLOW_OUTPUTS = "Saídas";
export const FLOW_BRANCHES = "Desvios";
export const FLOW_NONE = "Nenhum";
export const CODE_LABEL = "Código";
export const ILLUSTRATION_CAPTION = "Ilustração gerada por IA. Não é fonte.";
export const ILLUSTRATION_PREPARING = "Em preparação";
export const ILLUSTRATION_REDO = "Gerar outra";
export const ILLUSTRATION_RETRY = "Tentar de novo";
export const ILLUSTRATION_DESCRIPTION = "Descrição";

export const flowBranchText = (condition: string | null, target: string) => condition ? `Se ${condition} → ${target}` : `Em seguida → ${target}`;
