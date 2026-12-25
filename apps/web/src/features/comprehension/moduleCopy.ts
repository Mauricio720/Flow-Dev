import type { UnitV2 } from "@flow-dev/api";

export type UnitState = NonNullable<UnitV2["state"]>;

export const STATE_LABEL: Record<UnitState, string> = { planned: "planejado", done: "feito", passed: "passou", failed: "falhou", not_run: "não executado", unknown: "não informado" };
export const NOT_INFORMED = "não informado";
export const SITUATION_LABEL = "Situação";
export const SEVERITY_LABEL = "Severidade";
export const ALL_OPTION = "Todas";
export const LEARNS_LABEL = "O que você aprende";
export const OPENING_LABEL = "Abertura";
export const TYPICAL_MISTAKE_LABEL = "Erro comum";
export const EVIDENCE_COLUMN = "Evidências";
export const DOUBTFUL_FORCE = "Confira a força na fonte";
export const BACK_LABEL = "Voltar";
export const evidenceName = (title: string) => `Evidências de ${title}`;
export const TOTAL_LABEL = "Total";
export const ORIGIN_LABEL = "Origem";
export const ANALOGY_LABEL = "Correspondências";
export const ANALOGY_TEXT_LABEL = "Analogia";
