import type { ComprehensionExample, Module, Section } from "@flow-dev/api";
import { FAILURE_TEXT, type IllustrationSlot } from "@/features/comprehension";
import { SIMULATED_STATE_TITLE } from "./exampleCopy";
import { exampleSections } from "./exampleSections";

const SIMULATED_KEY = "estado-simulado";

function illustrationModule(example: ComprehensionExample): Module {
  const unitIds = example.content.units.slice(0, 1).map((unit) => unit.id);
  return { id: SIMULATED_KEY, questionId: null, title: "Analogia do exemplo", unitIds, emphasis: "standard", depth: "essential", type: "illustration", key: SIMULATED_KEY, purpose: "Mostrar a ideia central", scene: "Um farol que orienta barcos à noite", analogy: [{ element: "Farol", concept: "A regra principal", unitIds }] };
}

function imageState(example: ComprehensionExample, id: "pending" | "failed") {
  const section: Section = { id: SIMULATED_KEY, title: null, layout: "wide", opening: false, modules: [illustrationModule(example)] };
  const status = id === "pending" ? "preparing" as const : "failed" as const;
  const slot: IllustrationSlot = { key: SIMULATED_KEY, imageUrl: null, altText: null, status, reasonText: id === "failed" ? FAILURE_TEXT.image_missing : null };
  const content = { ...example.content, plan: null, sections: [section], units: example.content.units.slice(0, 1) };
  return { id, title: SIMULATED_STATE_TITLE[id], origin: null, props: { ...exampleSections(example), content, illustrations: [slot] } };
}

function readingState(example: ComprehensionExample, id: "partial" | "legacy") {
  const sections = id === "partial" ? [] : example.content.sections.slice(0, 1);
  const content = { ...example.content, plan: null, sections };
  return { id, title: SIMULATED_STATE_TITLE[id], origin: id, props: { ...exampleSections(example), content } };
}

export function simulatedStates(example: ComprehensionExample) {
  return [imageState(example, "pending"), imageState(example, "failed"), readingState(example, "partial"), readingState(example, "legacy")];
}
