import type { ExperienceContentV2, Goal, ReadingStep } from "@flow-dev/api";
import { contentV2, reportV2, section, textModule, unitV2 } from "./comprehensionV2";
import { comprehensionView, experienceView } from "./comprehensionView";

export const claimOf = (text: string, ...unitIds: string[]) => ({ text, unitIds });
export const GOAL: Goal = { statement: claimOf("Entender a spec sem se perder.", "u1"), problem: claimOf("A leitura confunde.", "u2"), audience: claimOf("Quem aprova.", "u1"), result: claimOf("Uma etapa por vez.", "u1"), outOfScope: null };

export const STEPS: ReadingStep[] = [
  { id: "goal", label: "Objetivo", empty: null, summary: null },
  { id: "change", label: "O que muda", empty: null, summary: claimOf("A leitura vira uma sequência.", "u2") },
  { id: "pending", label: "O que depende de você", empty: "Nenhuma decisão depende de você.", summary: null },
];

export function steppedContent(overrides: Partial<ExperienceContentV2> = {}) {
  const modules = [textModule("m1", "Hoje e depois", { emphasis: "lead" }), textModule("m2", "Detalhe um"), textModule("m3", "Detalhe dois")];
  return contentV2([section("change", modules)], { units: [unitV2("u1"), unitV2("u2"), unitV2("u3")], goal: GOAL, steps: STEPS, ...overrides });
}

export const steppedView = () => comprehensionView({ state: "ready", experience: experienceView({ content: steppedContent(), report: reportV2({ unansweredQuestions: ["O que falta?"] }) }) });
