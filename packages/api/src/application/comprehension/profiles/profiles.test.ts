import { describe, expect, it } from "vitest";
import { SKILL_HUMAN_PROFILES } from "../../services/skill-human/skillHumanProfiles";
import { DOCUMENT_PROFILES } from "./index";

describe("document comprehension profiles", () => {
  it("MC V-10a defines the document profiles with roles, reading, teaching, questions, and state reporting", () => {
    expect(DOCUMENT_PROFILES.map((profile) => profile.id)).toEqual(["spec", "criteria", "task", "review", "qa", "regression", "generic"]);
    expect(DOCUMENT_PROFILES.every((profile) => profile.roles.length > 0 && profile.reading.length > 0 && profile.teaching.length > 0 && profile.questions.length > 0 && profile.reportsState)).toBe(true);
  });

  it("CA-01 CA-16 CA-18 declares the reading sequence of each document and none for the other profiles", () => {
    const report = ["Resultado", "O que deu errado", "O que depende de você", "O que foi conferido"];
    const sequences = Object.fromEntries([...DOCUMENT_PROFILES, ...SKILL_HUMAN_PROFILES].map(({ id, steps }) => [id, steps?.map(({ label }) => label)]));
    expect(sequences).toEqual({
      spec: ["Objetivo", "O que muda", "Como fica", "Regras", "O que depende de você", "Cobertura"],
      criteria: ["Objetivo", "O que muda", "O que será aceito", "O que depende de você", "Como se prova"],
      task: ["Objetivo", "Passos", "O que muda", "O que depende de você", "Como se prova"],
      review: report, qa: report, regression: report,
      generic: undefined, skill: undefined, rule: undefined, instruction: undefined,
    });
    expect(DOCUMENT_PROFILES.filter(({ opensWithGoal }) => opensWithGoal).map(({ id }) => id)).toEqual(["spec", "criteria"]);
  });

  it("CA-05 CA-10 ties every step to a role the reading can use", () => {
    for (const { roles, steps = [] } of DOCUMENT_PROFILES) {
      const known = roles.map(({ id }) => id);
      expect(steps.flatMap((step) => step.roles).filter((role) => !known.includes(role))).toEqual([]);
      expect(steps.every(({ empty, guide }) => empty.length > 0 && guide.length > 0)).toBe(true);
    }
  });
});
