import type { StoredKnowledge } from "../src/application/database/dao/comprehensionWorkerDao";
import type { ExperienceContentV2 } from "../src/application/comprehension/contract/content";
import type { UnitV2 } from "../src/application/comprehension/contract/unit";

export function readingUnit(statement: string, excerpt: string): UnitV2 {
  return { id: "u1", role: "rules", statement, kind: "rule", force: "obligation", conditions: [], exceptions: [], basis: "explicit", evidence: [{ path: "SKILL.md", excerpt }], severity: null, state: null };
}

export function storedKnowledge(statement: string): StoredKnowledge {
  const report = { requiredUnits: 1, discardedUnits: 0, missingRoles: [], uncovered: [], unread: [], locations: {}, uncoveredRules: [], doubtfulForce: [], discardedModules: [], unansweredQuestions: [] };
  return { version: 2, units: [readingUnit(statement, statement)], report, choice: { provider: "claude", model: "sonnet", effort: "low" } };
}

export type Drawing = { key: string; purpose?: string; scene?: string };

const question = (id: string, representation: string, priority: 1 | 2) => ({ id, text: `Pergunta ${id}?`, priority, difficulty: "Há uma regra.", representation, why: "Mostra a regra.", learns: null, unitIds: ["u1"], assumptions: [] });

const moduleBase = (id: string, questionId: string) => ({ id, questionId, title: id, unitIds: ["u1"], emphasis: "standard" as const, depth: "essential" as const });

const illustration = ({ key, purpose = `Explicar ${key}`, scene = `Cena ${key}` }: Drawing) => ({ ...moduleBase(key, `q-${key}`), type: "illustration" as const, key, purpose, scene, analogy: [] });

export function compositionOf(statement: string, drawings: (string | Drawing)[] = []) {
  const all = drawings.map((drawing) => typeof drawing === "string" ? { key: drawing } : drawing);
  const questions = [question("q1", "text", 1), ...all.map(({ key }) => question(`q-${key}`, "illustration", 2))];
  const text = { ...moduleBase("m1", "q1"), type: "text" as const, body: statement };
  const pictures = all.map((drawing) => ({ id: `s-${drawing.key}`, title: null, opening: false, layout: "wide" as const, modules: [illustration(drawing)] }));
  const sections = [{ id: "s1", title: "Regra", opening: false, layout: "wide" as const, modules: [text] }, ...pictures];
  return { plan: { mentalModel: "Uma regra simples.", typicalMistake: null, questions }, sections };
}

export function contentOf(statement: string, drawings: (string | Drawing)[] = []): ExperienceContentV2 {
  return { version: 2, units: [readingUnit(statement, "Sempre rode os testes.")], ...compositionOf(statement, drawings) };
}

const claim = (text: string) => ({ text, unitIds: ["u1"] });

export function steppedCompositionOf(statement: string, emptySteps = ["change", "screens", "rules", "pending", "coverage"]) {
  const { plan, sections } = compositionOf(statement);
  const goal = { statement: claim(statement), problem: null, audience: null, result: null, outOfScope: null };
  return { plan, goal, sections: [{ ...sections[0]!, id: "goal" }], steps: [{ id: "goal", empty: false, summary: null }, ...emptySteps.map((id) => ({ id, empty: true, summary: null }))] };
}
