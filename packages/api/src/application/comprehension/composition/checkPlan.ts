import type { UnitV2 } from "../contract/unit";
import type { Plan } from "../contract/plan";
import { planSchema, questionSchema } from "../contract/plan";
import { LIMITS } from "../contract/limits";

const MODULE_TYPES = new Set(["text", "table", "map", "journey", "simulation", "comparison", "code", "storyboard", "screens", "cases", "chart", "illustration"]);

export function checkPlan(value: unknown, units: UnitV2[]) {
  if (value === null) return { plan: null, invalidQuestionIds: [] as string[], essentialInvalid: [] as string[] };
  const raw = record(value);
  const parsedBase = planSchema.safeParse({ ...raw, questions: [] });
  if (!parsedBase.success || !parsedBase.data || !Array.isArray(raw.questions)) return { plan: null, invalidQuestionIds: [] as string[], essentialInvalid: [] as string[] };
  const rawQuestions = raw.questions as unknown[];
  const ids = new Set(units.map((unit) => unit.id));
  const questions = rawQuestions.slice(0, LIMITS.questions).map((question) => questionSchema.safeParse(question));
  const invalidQuestionIds: string[] = [];
  const essentialInvalid: string[] = [];
  const seen = new Set<string>();
  let priorityOneCount = 0;
  const validQuestions = questions.flatMap((question, index) => {
    if (!question.success) return rejectMalformed(rawQuestions[index], invalidQuestionIds, essentialInvalid);
    const parsed = question.data;
    if (seen.has(parsed.id)) return [];
    seen.add(parsed.id);
    if (parsed.priority === 1 && ++priorityOneCount > LIMITS.priorityQuestions) { invalidQuestionIds.push(parsed.id); return []; }
    const unitIds = parsed.unitIds.filter((id) => ids.has(id));
    if (!MODULE_TYPES.has(parsed.representation) || unitIds.length === 0) {
      invalidQuestionIds.push(parsed.id);
      if (parsed.priority === 1) essentialInvalid.push(parsed.text);
      return [];
    }
    return [{ ...parsed, unitIds }];
  });
  const mistake = parsedBase.data.typicalMistake;
  const plan: Plan = { ...parsedBase.data, typicalMistake: mistake?.unitIds.every((id) => ids.has(id)) ? mistake : null, questions: validQuestions };
  return { plan, invalidQuestionIds, essentialInvalid };
}

function rejectMalformed(value: unknown, invalidIds: string[], essentialInvalid: string[]) {
  const raw = record(value);
  if (typeof raw.id === "string") invalidIds.push(raw.id);
  if (raw.priority === 1) essentialInvalid.push(typeof raw.text === "string" && raw.text.trim() ? raw.text : typeof raw.id === "string" ? raw.id : "pergunta sem identificação");
  return [];
}

function record(value: unknown) { return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}; }
