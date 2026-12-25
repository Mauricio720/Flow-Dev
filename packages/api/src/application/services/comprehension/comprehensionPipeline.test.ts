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
});
