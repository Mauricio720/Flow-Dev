import { describe, expect, it } from "vitest";
import type { Section } from "../contract/content";
import type { Module } from "../contract/module";
import type { UnitV2 } from "../contract/unit";
import type { StepDefinition } from "../readingSteps";
import { checkSteps } from "./checkSteps";

const step = (id: string, label: string): StepDefinition => ({ id, label, roles: [id], empty: `Sem ${label}.`, guide: "Explique." });
const definitions = [step("goal", "Objetivo"), step("rules", "Regras"), step("pending", "Pendências")];
const unit = (id: string, role: string): UnitV2 => ({ id, role, statement: id, kind: "rule", force: null, conditions: [], exceptions: [], basis: "explicit", evidence: [], severity: null, state: null });
const units = [unit("u1", "goal"), unit("u2", "rules")];
const module = (id: string, patch: Partial<Module> = {}) => ({ id, questionId: "q1", title: id, unitIds: ["u1"], emphasis: "standard", depth: "detail", type: "text", body: "Texto.", ...patch }) as Module;
const section = (id: string, modules = [module(`m-${id}`)]): Section => ({ id, title: "Livre", opening: true, layout: "split", modules });
const claim = (text: string, unitIds = ["u1"]) => ({ text, unitIds });
const filled = (id: string) => ({ id, empty: false, summary: claim(`Resumo ${id}`) });
const empty = (id: string) => ({ id, empty: true, summary: null });
const complete = { steps: [filled("rules"), empty("pending"), filled("goal")] };
const sections = [section("rules"), section("goal")];
const check = (patch: Partial<Parameters<typeof checkSteps>[0]> = {}) => checkSteps({ definitions, opensWithGoal: false, output: complete, sections, units, ...patch });

describe("checkSteps", () => {
  it("CA-01 returns the steps in the order of the document, whatever the order received", () => {
    const result = check();
    expect(result.refusals).toEqual([]);
    expect(result.steps.map(({ label }) => label)).toEqual(["Objetivo", "Regras", "Pendências"]);
    expect(result.sections.map(({ id, title, opening, layout }) => [id, title, opening, layout])).toEqual([["goal", null, false, "wide"], ["rules", null, false, "wide"]]);
  });

  it("CA-01 refuses an unknown and a repeated step", () => {
    expect(check({ output: { steps: [...complete.steps, empty("extra")] } }).refusals).toEqual([expect.stringContaining("“extra” não existe")]);
    expect(check({ sections: [...sections, section("extra")] }).refusals).toEqual([expect.stringContaining("“extra” não existe")]);
    expect(check({ sections: [...sections, section("rules", [module("m9")])] }).refusals).toEqual([expect.stringContaining("“rules” veio repetida")]);
    expect(check({ output: {} }).refusals).toEqual(["As etapas vieram fora do formato."]);
  });

  it("CA-10 refuses a step the document supports, even when declared empty, and a missing first step", () => {
    const declaredEmpty = check({ output: { steps: [filled("goal"), empty("rules"), empty("pending")] }, sections: [section("goal")] });
    expect(declaredEmpty.refusals).toEqual([expect.stringContaining("O documento trata de “Regras”")]);
    const withoutFirst = check({ output: { steps: [empty("goal"), filled("rules"), empty("pending")] }, sections: [section("rules")], units: [unit("u1", "rules")] });
    expect(withoutFirst.refusals).toEqual([expect.stringContaining("Falta a etapa inicial “Objetivo”")]);
  });

  it("CA-05 CA-10 accepts an empty step only when it is declared empty and nothing supports it", () => {
    expect(check().steps.at(-1)).toEqual({ id: "pending", label: "Pendências", empty: "Sem Pendências.", summary: null });
    expect(check({ output: { steps: [filled("goal"), filled("rules")] } }).refusals).toEqual([expect.stringContaining("“Pendências” precisa de resumo")]);
  });

  it("CA-10 refuses a summary that cites a claim that does not exist", () => {
    const output = { steps: [filled("goal"), { ...filled("rules"), summary: claim("Inventado", ["nada"]) }, empty("pending")] };
    expect(check({ output }).refusals).toEqual([expect.stringContaining("“Regras”")]);
  });

  it("CA-08 opens each step with one main module that is not an illustration", () => {
    const illustration = module("i1", { type: "illustration", key: "i1", purpose: "Ideia", scene: "Farol", analogy: [] } as Partial<Module>);
    const [goal] = check({ sections: [section("goal", [illustration, module("m1"), module("m2")]), section("rules")] }).sections;
    expect(goal!.modules.map(({ id, emphasis, depth }) => [id, emphasis, depth])).toEqual([["m1", "lead", "essential"], ["i1", "standard", "essential"], ["m2", "standard", "essential"]]);
  });

  it("CA-06 demands the goal sentence, accepts a missing answer and refuses an answer without a real claim", () => {
    const goal = { statement: claim("Para que serve."), problem: claim("O problema."), audience: null, result: null, outOfScope: null };
    const steps = [empty("goal"), filled("rules"), empty("pending")];
    const withGoal = (value: unknown) => check({ opensWithGoal: true, output: { steps, goal: value }, sections: [section("rules")] });
    expect(withGoal(goal)).toMatchObject({ refusals: [], goal, steps: [{ id: "goal", empty: null }, {}, {}] });
    expect(withGoal(null).refusals.join(" ")).toContain("frase em `goal.statement`");
    expect(withGoal({ ...goal, result: claim("Inventado", ["nada"]) }).refusals.join(" ")).toContain("cita uma afirmação que não existe");
  });
});
