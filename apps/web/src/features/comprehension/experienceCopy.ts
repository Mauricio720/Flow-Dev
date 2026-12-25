import type { Pane, UnitV2 } from "@flow-dev/api";

export const BASIS_LABEL: Record<UnitV2["basis"], string> = { explicit: "Na fonte", interpretation: "Interpretação", inference: "Inferência", hypothetical: "Exemplo hipotético", undefined: "Não definido" };
export const FORCE_LABEL: Record<NonNullable<UnitV2["force"]>, string> = { obligation: "Obrigação", prohibition: "Proibição", recommendation: "Recomendação", restriction: "Restrição" };
export const VERDICT_LABEL: Record<Pane["verdict"], string> = { right: "Certo", wrong: "Errado", neutral: "Cenário" };
export const VIEW_SOURCE = "Ver na fonte";
export const CONDITIONS_LABEL = "Quando";
export const EXCEPTIONS_LABEL = "Exceto";
export const SIMULATION_NOTICE = "Nada é executado";
export const SIMULATION_RESULT_LABEL = "Consequência";
export const FLOW_INPUTS = "Entradas";
export const FLOW_OUTPUTS = "Saídas";
export const FLOW_BRANCHES = "Desvios";
export const FLOW_NONE = "Nenhum";
export const CODE_LABEL = "Código";
export const ILLUSTRATION_CAPTION = "Ilustração gerada por IA. Não é fonte.";
export const ILLUSTRATION_PREPARING = "Em preparação";
export const ILLUSTRATION_REDO = "Gerar outra";
export const ILLUSTRATION_RETRY = "Tentar de novo";

export const flowBranchText = (condition: string | null, target: string) => condition ? `Se ${condition} → ${target}` : `Em seguida → ${target}`;
