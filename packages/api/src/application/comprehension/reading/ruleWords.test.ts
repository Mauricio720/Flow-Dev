import { describe, expect, it } from "vitest";
import { forceIsDoubtful, ruleWords } from "./ruleWords";

describe("rule words", () => {
  it("MC V-02f compares obligation and recommendation groups with whole words and ignores code", () => {
    expect(ruleWords("Recomenda-se revisar.")).toEqual({ obligation: false, recommendation: true });
    expect(ruleWords("`must` indeveria rodar.")).toEqual({ obligation: false, recommendation: false });
    expect(ruleWords("deve rodar; avoid atrasos.")).toEqual({ obligation: true, recommendation: true });
  });

  it("MC V-02e flags only force that disagrees with evidence words", () => {
    expect(forceIsDoubtful("obligation", "Recomenda revisar.")).toBe(true);
    expect(forceIsDoubtful("obligation", "Deve revisar.")).toBe(false);
    expect(forceIsDoubtful("recommendation", "Sem palavra de regra.")).toBe(false);
  });
});
