import type { ExperienceContentV2, Section } from "../contract/content";
import type { ExperienceReportV2 } from "../contract/report";
import type { UnitV2 } from "../contract/unit";
import type { SourceFile } from "../comprehensionSource";
import { assembleSections } from "./assembleSections";
import { checkPlan } from "./checkPlan";
import { checkShape } from "./checkShape";
import { discardRecord, refusalFor } from "./refusals";

type VerifyCompositionInput = { output: unknown; units: UnitV2[]; report: ExperienceReportV2; files: SourceFile[] };
export type CompositionCheck = { kind: "accepted"; content: ExperienceContentV2; report: ExperienceReportV2 } | { kind: "refused"; refusals: string[]; discardedReasons: string[] };

export function verifyComposition(input: VerifyCompositionInput): CompositionCheck {
  const output = record(input.output);
  if (!Array.isArray(output.sections)) return { kind: "refused", refusals: ["A explicação montada não passou na conferência."], discardedReasons: [] };
  const checkedPlan = checkPlan(output.plan, input.units);
  const shaped = checkShape(output.sections);
  const questionMap = new Map((checkedPlan.plan?.questions ?? []).map((question) => [question.id, question]));
  const assembled = assembleSections({ sections: shaped.sections, units: input.units, questionMap, invalidQuestions: new Set(checkedPlan.invalidQuestionIds), files: input.files, prior: shaped.discarded });
  return finish(input, assembled.sections, checkedPlan.plan, assembled.discarded, checkedPlan.essentialInvalid);
}

function finish(input: VerifyCompositionInput, sections: Section[], plan: ExperienceContentV2["plan"], discarded: { module: unknown; reason: string }[], invalidEssential: string[]): CompositionCheck {
  const answered = new Set(sections.flatMap((section) => section.modules.map((module) => module.questionId).filter((id): id is string => id !== null)));
  const unanswered = (plan?.questions ?? []).filter((question) => !answered.has(question.id));
  const priorityOne = unanswered.filter((question) => question.priority === 1);
  if (!sections.some((section) => section.modules.length) || priorityOne.length || invalidEssential.length) return refused(discarded, [...priorityOne.map((question) => `A pergunta “${question.text}” precisa de um módulo válido.`), ...invalidEssential.map((text) => `A pergunta essencial “${text}” é inválida e precisa ser refeita.`)]);
  const records = discarded.map(({ module, reason }) => discardRecord(module, reason));
  const report: ExperienceReportV2 = { ...input.report, unansweredQuestions: unanswered.map((question) => question.text), discardedModules: [...input.report.discardedModules, ...records] };
  return { kind: "accepted", content: { version: 2, units: input.units, plan, sections }, report };
}

function refused(discarded: { module: unknown; reason: string }[], extra: string[]): CompositionCheck {
  const refusals = discarded.map(({ module, reason }) => { const item = discardRecord(module, reason); return refusalFor(item.title, reason); });
  return { kind: "refused", refusals: ["A explicação montada não passou na conferência.", ...refusals, ...extra], discardedReasons: discarded.map(({ reason }) => reason) };
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
