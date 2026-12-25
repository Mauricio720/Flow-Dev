import type { Sense } from "@flow-dev/api";

export type SenseClasses = { stroke: string; ink: string; wash: string };
export const SENSE_LABEL: Record<Sense, string> = { structure: "Estrutura", decision: "Decisão", behavior: "Comportamento", attention: "Atenção", constraint: "Restrição", source: "Fonte" };

export const SENSE_CLASS: Record<Sense, SenseClasses> = {
  structure: { stroke: "border-sense-structure", ink: "text-sense-structure-ink", wash: "bg-sense-structure-wash" },
  decision: { stroke: "border-sense-decision", ink: "text-sense-decision-ink", wash: "bg-sense-decision-wash" },
  behavior: { stroke: "border-sense-behavior", ink: "text-sense-behavior-ink", wash: "bg-sense-behavior-wash" },
  attention: { stroke: "border-sense-attention", ink: "text-sense-attention-ink", wash: "bg-sense-attention-wash" },
  constraint: { stroke: "border-sense-constraint", ink: "text-sense-constraint-ink", wash: "bg-sense-constraint-wash" },
  source: { stroke: "border-line", ink: "text-ink-2", wash: "bg-surface" },
};
