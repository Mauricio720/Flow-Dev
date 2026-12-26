import { describe, expect, it } from "vitest";
import type { UnitV2 } from "../contract/unit";
import type { ExperienceReportV2 } from "../contract/report";
import { verifyComposition } from "./verifyComposition";

const unit: UnitV2 = { id: "u1", role: null, statement: "Uma regra.", kind: "rule", force: null, conditions: [], exceptions: [], basis: "explicit", evidence: [{ path: "guide.md", excerpt: "Uma regra." }], severity: null, state: null };
const report: ExperienceReportV2 = { requiredUnits: 1, discardedUnits: 0, missingRoles: [], uncovered: [], unread: [], locations: {}, uncoveredRules: [], doubtfulForce: [], discardedModules: [], unansweredQuestions: [] };
const question = { id: "q1", text: "Pergunta q1?", why: "Mostra o caminho.", difficulty: "Há condições.", learns: null, assumptions: [], priority: 1, representation: "text", unitIds: ["u1"] };
const base = { unitIds: ["u1"], emphasis: "standard", depth: "essential" };
const text = { ...base, id: "m1", questionId: "q1", title: "Texto", type: "text", body: "Explicação." };
const illustration = (id: string, questionId = "q1") => ({ ...base, id, questionId, title: id, type: "illustration", key: id, purpose: "Representar sem copiar", scene: "Um farol conduz barcos por canais.", analogy: [] });
const check = (modules: unknown[]) => verifyComposition({ output: { plan: { mentalModel: "Ideia", typicalMistake: null, questions: [question] }, sections: [{ id: "s1", title: null, opening: false, layout: "split", modules }] }, units: [unit], report, files: [{ path: "guide.md", text: "Uma regra." }] });

describe("supporting illustrations", () => {
  it("keeps illustrations next to the module that answers the same question", () => {
    const result = check([text, illustration("i1"), illustration("i2")]);
    expect(result.kind).toBe("accepted");
    if (result.kind !== "accepted") return;
    expect(result.content.sections[0]?.modules.map((module) => module.type)).toEqual(["text", "illustration", "illustration"]);
    expect(result.report.discardedModules).toEqual([]);
  });

  it("does not let an illustration alone answer an essential question of another representation", () => {
    const result = check([illustration("i1")]);
    expect(result.kind).toBe("refused");
    if (result.kind === "refused") expect(result.refusals.join(" ")).toContain("Pergunta q1?");
  });

  it("discards an illustration that cites a question outside the plan", () => {
    const result = check([text, illustration("i1", "missing")]);
    expect(result.kind).toBe("accepted");
    if (result.kind === "accepted") expect(result.report.discardedModules).toMatchObject([{ title: "i1", reason: "no_question" }]);
  });
});
