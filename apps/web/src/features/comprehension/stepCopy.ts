import type { Goal } from "@flow-dev/api";

export const STEPS_LABEL = "Etapas da leitura";
export const PREVIOUS_STEP = "Anterior";
export const NEXT_STEP = "Próxima";
export const GOAL_ANSWERS_LABEL = "Respostas do objetivo";
export const GOAL_NOT_STATED = "O documento não diz.";
export const GOAL_ANSWERS: { key: Exclude<keyof Goal, "statement">; label: string }[] = [
  { key: "problem", label: "Problema" },
  { key: "audience", label: "Para quem" },
  { key: "result", label: "Resultado" },
  { key: "outOfScope", label: "Fica de fora" },
];

export const stepPositionText = (index: number, total: number) => `Etapa ${index + 1} de ${total}`;
export const stepSummaryLabel = (label: string) => `resumo de ${label}`;
export const moreText = (count: number) => `Ver mais (${count})`;
