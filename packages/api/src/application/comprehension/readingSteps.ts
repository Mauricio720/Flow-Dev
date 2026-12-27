import type { Claim } from "./contract/unit";

export type StepDefinition = { id: string; label: string; roles: string[]; empty: string; guide: string };
export type ReadingStep = { id: string; label: string; empty: string | null; summary: Claim | null };

export const PENDING_STEP: StepDefinition = {
  id: "pending", label: "O que depende de você", roles: ["pending"], empty: "Nenhuma decisão depende de você.",
  guide: "Diga o que falta decidir e o que muda conforme a resposta. Só entra o que o documento deixa em aberto para a pessoa.",
};
