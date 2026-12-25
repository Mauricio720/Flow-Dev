import type { ExperienceContentV2, ExperienceReportV2, Module, Plan, Question, Section, UnitV2 } from "@flow-dev/api";
import type { ExperienceSectionsProps, ModuleOf } from "@/features/comprehension/moduleContract";

export function unitV2(id: string, overrides: Partial<UnitV2> = {}): UnitV2 {
  return { id, role: "rules", statement: `Afirmação ${id}`, kind: "rule", force: null, conditions: [], exceptions: [], basis: "explicit", evidence: [{ path: "SKILL.md", excerpt: `trecho ${id}` }], severity: null, state: null, ...overrides };
}

export function moduleBase(id: string, title: string, unitIds = ["u1"]) {
  return { id, questionId: null, title, unitIds, emphasis: "standard" as const, depth: "essential" as const };
}

export const textModule = (id: string, title: string, overrides: Partial<ModuleOf<"text">> = {}): ModuleOf<"text"> => ({ ...moduleBase(id, title), type: "text", body: `Corpo de ${title}.`, ...overrides });

export const tableModule = (overrides: Partial<ModuleOf<"table">> = {}): ModuleOf<"table"> => ({ ...moduleBase("tabela", "Cobertura"), type: "table", columns: ["Cenário", "Resultado"], rows: [{ cells: [{ text: "Login", stateUnitId: null }, { text: "", stateUnitId: "u1" }], unitIds: ["u1"] }], ...overrides });

export const section = (id: string, modules: Module[], overrides: Partial<Section> = {}): Section => ({ id, title: null, layout: "wide", opening: false, modules, ...overrides });

export const question = (id: string, overrides: Partial<Question> = {}): Question => ({ id, text: `Pergunta ${id}?`, priority: 1, difficulty: "Há condições.", representation: "text", why: "Mostra o caminho.", learns: null, unitIds: ["u1"], assumptions: [], ...overrides });

export const plan = (questions: Question[] = [], overrides: Partial<Plan> = {}): Plan => ({ mentalModel: "A revisão é um funil.", typicalMistake: null, questions, ...overrides });

export const contentV2 = (sections: Section[], overrides: Partial<ExperienceContentV2> = {}): ExperienceContentV2 => ({ version: 2, units: [unitV2("u1")], plan: null, sections, ...overrides });

export const reportV2 = (overrides: Partial<ExperienceReportV2> = {}): ExperienceReportV2 => ({ requiredUnits: 1, discardedUnits: 0, missingRoles: [], uncovered: [], unread: [], locations: {}, uncoveredRules: [], doubtfulForce: [], discardedModules: [], unansweredQuestions: [], ...overrides });

export function sectionsProps(content: ExperienceContentV2, overrides: Partial<ExperienceSectionsProps> = {}): ExperienceSectionsProps {
  return { content, report: reportV2(), files: [{ path: "SKILL.md", text: "# Regras\n\ntrecho u1\n" }], roles: [{ id: "objective", label: "objetivo" }], literalPanes: [], illustrations: [], ...overrides };
}
