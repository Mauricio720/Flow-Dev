import type { Section } from "../contract/content";
import { composedStepsSchema, type Goal } from "../contract/steps";
import type { Claim, UnitV2 } from "../contract/unit";
import type { ReadingStep, StepDefinition } from "../readingSteps";
import { checkGoal } from "./checkGoal";
import { stepSection } from "./stepSection";

type StepsInput = { definitions: StepDefinition[]; opensWithGoal: boolean; output: Record<string, unknown>; sections: Section[]; units: UnitV2[] };
type ComposedStep = { id: string; empty: boolean; summary: Claim | null };
type StepContext = Pick<StepsInput, "definitions" | "sections" | "units"> & { composed: ComposedStep[]; goal: Goal | null };
type CheckedStep = { step: ReadingStep; section: Section | null } | { refusal: string };
export type StepsCheck = { refusals: string[]; steps: ReadingStep[]; goal: Goal | null; sections: Section[] };

const MALFORMED = "As etapas vieram fora do formato.";

export function checkSteps(input: StepsInput): StepsCheck {
  const parsed = composedStepsSchema.safeParse(input.output.steps);
  if (!parsed.success) return { refusals: [MALFORMED], steps: [], goal: null, sections: [] };
  const { goal, refusals: goalRefusals } = input.opensWithGoal ? checkGoal(input.output.goal, input.units) : { goal: null, refusals: [] };
  const context = { ...input, composed: parsed.data, goal };
  const checked = input.definitions.map((definition) => checkStep(definition, context));
  const refusals = [...identityRefusals(context), ...goalRefusals, ...checked.flatMap((item) => "refusal" in item ? [item.refusal] : [])];
  const valid = checked.flatMap((item) => "step" in item ? [item] : []);
  return { refusals, goal, steps: valid.map(({ step }) => step), sections: valid.flatMap(({ section }) => section ? [section] : []) };
}

function identityRefusals({ definitions, composed, sections }: StepContext) {
  const known = new Set(definitions.map(({ id }) => id));
  const lists = [composed.map(({ id }) => id), sections.map(({ id }) => id)];
  const unknown = new Set(lists.flat().filter((id) => !known.has(id)));
  const repeated = new Set(lists.flatMap((ids) => ids.filter((id, index) => ids.indexOf(id) !== index)));
  return [...[...unknown].map((id) => `A etapa “${id}” não existe na sequência deste documento.`), ...[...repeated].map((id) => `A etapa “${id}” veio repetida.`)];
}

function checkStep(definition: StepDefinition, context: StepContext): CheckedStep {
  const { id, label } = definition;
  const composed = context.composed.find((step) => step.id === id);
  const section = context.sections.find((item) => item.id === id);
  const initial = context.definitions[0] === definition;
  if (initial && context.goal) return { step: { id, label, empty: null, summary: null }, section: section ? stepSection(section) : null };
  const summary = citesKnownUnits(composed?.summary, context.units);
  if (summary && section) return { step: { id, label, empty: null, summary }, section: stepSection(section) };
  if (initial) return { refusal: `Falta a etapa inicial “${label}”, com o resumo e um módulo válido.` };
  if (context.units.some(({ role }) => role !== null && definition.roles.includes(role))) return { refusal: `O documento trata de “${label}”, mas a etapa veio sem resumo ou sem módulo válido.` };
  if (!composed?.empty || section) return { refusal: `A etapa “${label}” precisa de resumo e módulo válidos, ou de \`empty\` verdadeiro e nenhum módulo.` };
  return { step: { id, label, empty: definition.empty, summary: null }, section: null };
}

function citesKnownUnits(summary: Claim | null | undefined, units: UnitV2[]) {
  return summary?.unitIds.every((id) => units.some((unit) => unit.id === id)) ? summary : null;
}
