import { describe, expect, it } from "vitest";
import type { UnitV2 } from "../contract/unit";
import { checkPlan } from "./checkPlan";

const units: UnitV2[] = [{ id: "u1", role: null, statement: "Uma regra.", kind: "rule", force: null, conditions: [], exceptions: [], basis: "explicit", evidence: [], severity: null, state: null }];
const question = { id: "q1", text: "O que muda?", why: "Mostra o caminho.", difficulty: "Há condições.", learns: "O que muda o resultado.", assumptions: [], priority: 1, representation: "map", unitIds: ["u1"] };
const plan = { mentalModel: "Um processo.", typicalMistake: null, questions: [question] };

describe("checkPlan", () => {
  it("MC V-03a removes questions with unknown units or unsupported representations", () => {
    const result = checkPlan({ ...plan, questions: [question, { ...question, id: "q2", unitIds: ["missing"] }, { ...question, id: "q3", representation: "unknown" }, { id: "q4", text: "Sem motivo", why: "", priority: 1, representation: "map", unitIds: ["u1"] }] }, units);
    expect(result).toMatchObject({ plan: { questions: [question] }, invalidQuestionIds: ["q2", "q3", "q4"] });
  });

  it("MC V-03b keeps a null plan and rejects malformed plan data", () => {
    expect(checkPlan(null, units)).toMatchObject({ plan: null, invalidQuestionIds: [] });
    expect(checkPlan({ mentalModel: "", typicalMistake: null, questions: [] }, units).plan).toBeNull();
  });

  it("MC V-03a keeps at most six questions and three priority-one questions", () => {
    const questions = [question, { ...question, id: "q2", priority: 1 }, { ...question, id: "q3", priority: 1 }, { ...question, id: "q4", priority: 1 }, ...Array.from({ length: 4 }, (_, index) => ({ ...question, id: `q${index + 5}`, priority: 2 as const }))];
    const result = checkPlan({ ...plan, questions }, units);
    expect(result.plan?.questions.map(({ id }) => id)).toEqual(["q1", "q2", "q3", "q5", "q6"]);
    expect(result.essentialInvalid).toEqual([]);
  });

  it("MC V-03a retains a question with at least one known unit and keeps the first repeated ID", () => {
    const result = checkPlan({ ...plan, questions: [question, { ...question, text: "Substituta", unitIds: ["missing"] }, { ...question, id: "q2", unitIds: ["u1", "missing"] }] }, units);
    expect(result.plan?.questions.map(({ id, text, unitIds }) => ({ id, text, unitIds }))).toEqual([{ id: "q1", text: question.text, unitIds: ["u1"] }, { id: "q2", text: question.text, unitIds: ["u1"] }]);
  });
});
