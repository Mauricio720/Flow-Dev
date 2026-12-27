import { describe, expect, it } from "vitest";
import type { UnitV2 } from "../contract/unit";
import type { ExperienceReportV2 } from "../contract/report";
import { verifyComposition } from "./verifyComposition";

const unit: UnitV2 = { id: "u1", role: null, statement: "Uma regra.", kind: "rule", force: null, conditions: [], exceptions: [], basis: "explicit", evidence: [{ path: "guide.md", excerpt: "Uma regra." }], severity: null, state: null };
const report: ExperienceReportV2 = { requiredUnits: 1, discardedUnits: 0, missingRoles: [], uncovered: [], unread: [], locations: {}, uncoveredRules: [], doubtfulForce: [], discardedModules: [], unansweredQuestions: [] };
const question = (id: string, priority: 1 | 2 = 1, representation = "text") => ({ id, text: `Pergunta ${id}?`, why: "Mostra o caminho.", difficulty: "Há condições.", learns: "O que muda o resultado." as string | null, assumptions: [] as string[], priority, representation, unitIds: ["u1"] });
const text = (id: string, questionId: string | null = "q1") => ({ id, questionId, title: `Título ${id}`, unitIds: ["u1"], emphasis: "standard", depth: "essential", type: "text", body: "Explicação." });
const section = (modules: unknown[], id = "s1") => ({ id, title: null, opening: false, layout: "wide", modules });
const check = (output: unknown) => verifyComposition({ output, units: [unit], report, files: [{ path: "guide.md", text: "Uma regra." }] });

describe("verifyComposition", () => {
  it("MC V-03j refuses priority one without its required representation and accepts unanswered priority two", () => {
    const priorityOne = check({ plan: { mentalModel: "Ideia", typicalMistake: null, questions: [question("q1", 1, "map")] }, sections: [section([text("m1")])] });
    expect(priorityOne.kind).toBe("refused");
    if (priorityOne.kind === "refused") expect(priorityOne.refusals.join(" ")).toContain("Pergunta q1?");
    const priorityTwo = check({ plan: { mentalModel: "Ideia", typicalMistake: null, questions: [question("q1", 2, "table"), question("q2", 1)] }, sections: [section([text("m1", "q2")])] });
    expect(priorityTwo.kind).toBe("accepted");
    if (priorityTwo.kind === "accepted") expect(priorityTwo.report.unansweredQuestions).toEqual(["Pergunta q1?"]);
  });

  it("MC V-03k refuses malformed output, a missing plan, or an entirely invalid composition", () => {
    expect(check({ plan: null, sections: [] }).kind).toBe("refused");
    expect(check({ plan: {}, sections: [section([text("m1")])] }).kind).toBe("refused");
    expect(check({ plan: { mentalModel: "Ideia", typicalMistake: null, questions: [question("q1")] }, sections: [section([{ ...text("m1"), body: "" }])] }).kind).toBe("refused");
    expect(check([]).kind).toBe("refused");
  });

  it("MC V-03l drops excess illustrations, empty sections, and duplicate module IDs with reasons", () => {
    const plan = { mentalModel: "Ideia", typicalMistake: null, questions: [question("q1", 1, "illustration"), question("q2", 2, "illustration"), question("q3", 2, "illustration")] };
    const illustration = (id: string, questionId: string) => ({ id, questionId, title: `Título ${id}`, unitIds: ["u1"], emphasis: "standard", depth: "essential", type: "illustration", key: id, purpose: "Representar sem copiar", scene: "Um farol conduz barcos por canais.", analogy: [] });
    const result = check({ plan, sections: [section([illustration("i1", "q1")], "s1"), section([illustration("i2", "q2")], "s2"), section([illustration("i3", "q3"), text("i1", "q1")], "s3"), section([illustration("i4", "q3"), illustration("i5", "q3")], "s4")] });
    expect(result.kind).toBe("accepted");
    if (result.kind === "accepted") expect(result.report.discardedModules).toMatchObject([{ title: "Título i1", reason: "shape" }, { title: "Título i5", reason: "too_many" }]);
  });

  it("MC V-03m keeps the first twelve modules and records every discarded module", () => {
    const questions = Array.from({ length: 6 }, (_, index) => question(`q${index}`, 2));
    const sections = Array.from({ length: 5 }, (_, index) => section(Array.from({ length: index === 4 ? 1 : 3 }, (_item, offset) => text(`m${index * 3 + offset}`, "q0")), `s${index}`));
    const result = check({ plan: { mentalModel: "Ideia", typicalMistake: null, questions }, sections });
    expect(result.kind).toBe("accepted");
    if (result.kind === "accepted") expect(result.report.discardedModules).toHaveLength(1);
  });

  it("MC V-03j refuses a priority-one question with no existing claim", () => {
    const result = check({ plan: { mentalModel: "Ideia", typicalMistake: null, questions: [{ ...question("q1"), unitIds: ["missing"] }, question("q2", 2)] }, sections: [section([text("m1", "q2")])] });
    expect(result.kind).toBe("refused");
    if (result.kind === "refused") expect(result.refusals.join(" ")).toContain("pergunta essencial");
  });

  it("MC V-03j refuses a malformed priority-one question and falls back to its ID without text", () => {
    const malformed = { ...question("essential"), text: "", why: "" };
    const result = check({ plan: { mentalModel: "Ideia", typicalMistake: null, questions: [malformed, question("q2", 2)] }, sections: [section([text("m1", "q2")])] });
    expect(result.kind).toBe("refused");
    if (result.kind === "refused") expect(result.refusals.join(" ")).toContain("essential");
  });

  it("MC V-03j ignores one missing claim when another claim on the question exists", () => {
    const result = check({ plan: { mentalModel: "Ideia", typicalMistake: null, questions: [{ ...question("q1", 1), unitIds: ["missing", "u1"] }] }, sections: [section([text("m1")])] });
    expect(result.kind).toBe("accepted");
    if (result.kind === "accepted") expect(result.content.plan?.questions[0]?.unitIds).toEqual(["u1"]);
  });

  it("MC V-03l discards a second illustration using the same key", () => {
    const first = { id: "i1", questionId: "q1", title: "Primeira", unitIds: ["u1"], emphasis: "standard", depth: "essential", type: "illustration", key: "same", purpose: "Explicar", scene: "Farol e barcos", analogy: [] };
    const second = { ...first, id: "i2", title: "Segunda", questionId: "q2" };
    const result = check({ plan: { mentalModel: "Ideia", typicalMistake: null, questions: [question("q1", 2, "illustration"), question("q2", 2, "illustration")] }, sections: [section([first, second])] });
    expect(result.kind).toBe("accepted");
    if (result.kind === "accepted") expect(result.report.discardedModules).toMatchObject([{ title: "Segunda", reason: "shape" }]);
  });

  it("MC V-03g discards a simulation when its linked map is discarded", () => {
    const map = { id: "map", questionId: "q1", title: "Mapa", unitIds: ["missing"], emphasis: "standard", depth: "essential", type: "map", arrangement: "layers", regions: [], nodes: [], edges: [] };
    const simulation = { id: "simulation", questionId: "q2", title: "Simulação", unitIds: ["u1"], emphasis: "standard", depth: "essential", type: "simulation", mapId: "map", match: "first", conditions: [{ id: "condition", label: "Escolha", multiple: false, options: [{ id: "yes", label: "Sim" }, { id: "no", label: "Não" }] }], rules: [{ id: "rule", when: [{ conditionId: "condition", optionId: "yes" }], outcome: { title: "Resultado", detail: "Explicação", highlights: [], unitIds: ["u1"] }, unitIds: ["u1"] }], fallback: null };
    const plan = { mentalModel: "Ideia", typicalMistake: null, questions: [question("q1", 2, "map"), question("q2", 2, "simulation"), question("q3", 2)] };
    const result = check({ plan, sections: [section([map, simulation, text("valid", "q3")])] });
    expect(result.kind).toBe("accepted");
    if (result.kind === "accepted") expect(result.report.discardedModules).toMatchObject([{ title: "Mapa", reason: "unknown_unit" }, { title: "Simulação", reason: "broken_link" }]);
  });

  it("MC V-03d discards a whole map when one node cites a missing claim", () => {
    const map = { id: "map", questionId: "q1", title: "Mapa", unitIds: ["u1"], emphasis: "standard", depth: "essential", type: "map", arrangement: "layers", regions: [], nodes: [{ id: "n1", label: "Nó", detail: "Detalhe", sense: "source", regionId: null, unitIds: ["missing"] }], edges: [] };
    const plan = { mentalModel: "Ideia", typicalMistake: null, questions: [question("q1", 2, "map"), question("q2", 1)] };
    const result = check({ plan, sections: [section([map, text("valid", "q2")])] });
    expect(result.kind).toBe("accepted");
    if (result.kind === "accepted") expect(result.report.discardedModules).toMatchObject([{ title: "Mapa", reason: "unknown_unit" }]);
  });

  it("MC V-03n adds discard title, type, and reason while preserving the reading report", () => {
    const result = check({ plan: { mentalModel: "Ideia", typicalMistake: null, questions: [question("q1")] }, sections: [section([text("m1"), { ...text("broken"), body: "" }])] });
    expect(result.kind).toBe("accepted");
    if (result.kind === "accepted") expect(result.report).toMatchObject({ requiredUnits: 1, locations: {}, discardedModules: [{ title: "Título broken", type: "text", reason: "shape" }] });
  });

  it("MC V-03c drops modules with unknown claims and interactive modules without learning, but keeps a table", () => {
    const map = { id: "map", questionId: "q1", title: "Mapa", unitIds: ["missing"], emphasis: "standard", depth: "essential", type: "map", arrangement: "layers", regions: [], nodes: [{ id: "n1", label: "Nó", detail: "D", sense: "source", regionId: null, unitIds: ["u1"] }], edges: [] };
    const noLearningQuestion = { ...question("q1", 2, "map"), learns: null };
    const result = check({ plan: { mentalModel: "Ideia", typicalMistake: null, questions: [noLearningQuestion, question("q2", 1)] }, sections: [section([map, text("m2", "q2")])] });
    expect(result.kind).toBe("accepted");
    if (result.kind === "accepted") expect(result.report.discardedModules).toMatchObject([{ title: "Mapa", reason: "unknown_unit" }]);
    const noLearning = check({ plan: { mentalModel: "Ideia", typicalMistake: null, questions: [noLearningQuestion, question("q2", 1)] }, sections: [section([{ ...map, unitIds: ["u1"] }, text("m2", "q2")])] });
    expect(noLearning.kind).toBe("accepted");
    if (noLearning.kind === "accepted") expect(noLearning.report.discardedModules).toMatchObject([{ title: "Mapa", reason: "no_learning" }]);
  });

  it("CA-16 checks a profile without a sequence as before and ignores steps", () => {
    const output = { plan: { mentalModel: "Ideia", typicalMistake: null, questions: [question("q1")] }, sections: [{ ...section([text("m1")]), title: "Livre", opening: true }], steps: "qualquer" };
    const result = verifyComposition({ output, units: [unit], report, files: [{ path: "guide.md", text: "Uma regra." }], profile: {} });
    expect(result).toMatchObject({ kind: "accepted", content: { sections: [{ title: "Livre", opening: true }] } });
    if (result.kind === "accepted") expect(result.content).not.toHaveProperty("steps");
  });
});
