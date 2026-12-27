import { describe, expect, it } from "vitest";
import type { ComprehensionTextGateway } from "../../comprehension/comprehensionGateways";
import type { UnitV2 } from "../../comprehension/contract/unit";
import type { ExperienceReportV2 } from "../../comprehension/contract/report";
import { ComprehensionPipeline } from "./comprehensionPipeline";

const unit: UnitV2 = { id: "u1", role: "requirement", statement: "Deve rodar.", kind: "requirement", force: "obligation", conditions: [], exceptions: [], basis: "explicit", evidence: [{ path: "spec.md", excerpt: "Deve rodar." }], severity: null, state: null };
const report: ExperienceReportV2 = { requiredUnits: 1, discardedUnits: 0, missingRoles: [], uncovered: [], unread: [], locations: {}, uncoveredRules: [], doubtfulForce: [], discardedModules: [], unansweredQuestions: [] };
const profile = { id: "spec", roles: [{ id: "requirement", label: "requisito" }], reading: "Extraia.", teaching: "Explique.", questions: ["Como?"], reportsState: true };
const files = [{ path: "spec.md", text: "Deve rodar." }];
const plan = { mentalModel: "Modelo", typicalMistake: null, questions: [{ id: "q1", text: "Como?", why: "Frase direta.", difficulty: "Há condições.", learns: null, assumptions: [], priority: 1, representation: "text", unitIds: ["u1"] }] };
const valid = { plan, sections: [{ id: "s1", title: null, opening: false, layout: "wide", modules: [{ id: "m1", questionId: "q1", title: "Requisito", unitIds: ["u1"], emphasis: "standard", depth: "essential", type: "text", body: "Deve rodar." }] }] };

function gateway(outputs: unknown[], reads: UnitV2[] = [unit]) {
  const seen: { output: unknown; refusals: string[] }[] = [];
  const textGateway: ComprehensionTextGateway = {
    read: async () => reads,
    compose: async (input) => { const output = outputs[seen.length] ?? outputs.at(-1); seen.push({ output, refusals: input.refusals }); return output; },
  };
  return { pipeline: new ComprehensionPipeline(textGateway), seen };
}

describe("ComprehensionPipeline", () => {
  it("MC V-05f reuses one reading when first composition is refused and second is accepted", async () => {
    const instance = gateway([{ plan: null, sections: [] }, valid]);
    const input = { choice: { provider: "claude" as const, model: "sonnet", effort: "low" as const }, profile, files, unread: [], signal: new AbortController().signal };
    const reading = await instance.pipeline.read(input);
    const result = await instance.pipeline.compose({ ...input, reading });
    expect(result).toMatchObject({ attempts: 2, content: { version: 2 } });
    expect(instance.seen).toHaveLength(2);
    expect(instance.seen[1]?.refusals[0]).toContain("não passou na conferência");
  });

  it("MC V-05g stops after two refusals and never makes a third composition call", async () => {
    const instance = gateway([{ plan: null, sections: [] }]);
    const reading = { units: [unit], report };
    await expect(instance.pipeline.compose({ choice: { provider: "claude", model: "sonnet", effort: "low" }, profile, files, unread: [], reading, signal: new AbortController().signal })).rejects.toMatchObject({ reason: "composition_invalid", details: { attempts: 2, units: 1 } });
    expect(instance.seen).toHaveLength(2);
  });

  it("MC V-05h does not compose when reading has low fidelity or no valid claims", async () => {
    for (const units of [[{ ...unit, evidence: [{ path: "spec.md", excerpt: "missing" }] }], []] as UnitV2[][]) {
      const instance = gateway([], units);
      const input = { choice: { provider: "claude" as const, model: "sonnet", effort: "low" as const }, profile, files, unread: [], signal: new AbortController().signal };
      const expected = units.length ? "low_fidelity" : "invalid_output";
      await expect(instance.pipeline.read(input)).rejects.toMatchObject({ reason: expected });
      expect(instance.seen).toHaveLength(0);
    }
  });

  it("CA-10 CA-11 asks once more when a supported step is missing and then gives up with the reason", async () => {
    const stepped = { ...profile, steps: [{ id: "goal", label: "Objetivo", roles: ["goal"], empty: "Sem objetivo.", guide: "Diga." }, { id: "rules", label: "Regras", roles: ["requirement"], empty: "Sem regras.", guide: "Mostre." }] };
    const summary = { text: "Deve rodar.", unitIds: ["u1"] };
    const missing = { ...valid, goal: null, sections: [{ ...valid.sections[0], id: "goal" }], steps: [{ id: "goal", empty: false, summary }, { id: "rules", empty: true, summary: null }] };
    const second = { ...valid.sections[0]!, id: "rules", modules: [{ ...valid.sections[0]!.modules[0]!, id: "m2" }] };
    const complete = { ...missing, sections: [...missing.sections, second], steps: [missing.steps[0], { id: "rules", empty: false, summary }] };
    const input = { choice: { provider: "claude" as const, model: "sonnet", effort: "low" as const }, profile: stepped, files, unread: [], reading: { units: [unit], report }, signal: new AbortController().signal };
    const recovered = gateway([missing, complete]);
    expect(await recovered.pipeline.compose(input)).toMatchObject({ attempts: 2, content: { steps: [{ label: "Objetivo" }, { label: "Regras" }] } });
    expect(recovered.seen[1]!.refusals.join(" ")).toContain("O documento trata de “Regras”");
    const lost = gateway([missing]);
    await expect(lost.pipeline.compose(input)).rejects.toMatchObject({ reason: "composition_invalid", details: { attempts: 2 } });
    expect(lost.seen).toHaveLength(2);
  });
});
