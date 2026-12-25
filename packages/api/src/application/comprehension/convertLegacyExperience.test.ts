import { describe, expect, it } from "vitest";
import type { ExperienceContent, Unit } from "./experienceContent";
import type { ExperienceReport } from "./experienceReport";
import { convertLegacyExperience } from "./convertLegacyExperience";

const unit: Unit = { id: "u1", role: null, statement: "Roda os testes.", kind: "criterion", force: "obligation", conditions: [], exceptions: [], basis: "explicit", evidence: [{ path: "spec.md", excerpt: "Roda os testes." }] };
const common = { id: "b1", depth: "technical" as const, title: "Teste", unitIds: ["u1"] };
const content: ExperienceContent = { version: 1, units: [unit], blocks: [
  { ...common, type: "text", body: "Texto" },
  { ...common, id: "table", type: "table", columns: ["A"], rows: [["B"]] },
  { ...common, id: "flow", type: "flow", nodes: [{ id: "n1", label: "Etapa", detail: "Detalhe", inputs: [], outputs: [], unitIds: ["u1"] }], edges: [] },
  { ...common, id: "sim", type: "simulation", conditions: [{ id: "c1", label: "Escolha", options: [{ id: "o1", label: "Sim" }, { id: "o2", label: "Não" }] }], rules: [], fallback: { title: "Padrão", detail: "Resultado padrão", unitIds: ["u1"] } },
  { ...common, id: "comparison", type: "comparison", scenarios: [{ title: "Certo", verdict: "right", body: "Correto", code: null, unitIds: ["u1"] }, { title: "Errado", verdict: "wrong", body: "Incorreto", code: null, unitIds: ["u1"] }] },
  { ...common, id: "image", type: "illustration", key: "fig", purpose: "Explicar", scene: "Uma cena" },
] };
const report: ExperienceReport = { requiredUnits: 1, discardedUnits: 0, missingRoles: [], uncovered: [], unread: [], locations: { u1: [{ path: "spec.md", start: 0, end: 14 }] } };

describe("legacy experience conversion", () => {
  it("MC V-06a MC V-06b MC V-06c MC V-06d preserves claims, evidence, simulation, and all six blocks in order", () => {
    const converted = convertLegacyExperience(content, report);
    expect(converted.content.sections.map((section) => section.modules[0]?.type)).toEqual(["text", "table", "journey", "simulation", "comparison", "illustration"]);
    expect(converted.content.units[0]).toEqual({ ...unit, severity: null, state: null });
    expect(converted.report.locations).toEqual(report.locations);
    expect(converted.report.uncoveredRules).toEqual([]);
    expect(converted.content.sections.map((section) => section.modules[0]?.depth)).toEqual(Array(6).fill("detail"));
    expect(converted.content.sections[2]?.modules[0]).toMatchObject({ steps: [{ sense: "source" }] });
    expect(converted.content.sections.every((section) => section.title === null && section.opening === false)).toBe(true);
    expect(converted.content.plan).toBeNull();
    expect(converted.content.sections[3]?.modules[0]).toMatchObject({ match: "first", mapId: null, fallback: { title: "Padrão" } });
    expect(converted.content.sections[4]?.modules[0]).toMatchObject({ axis: "right_wrong", aspects: [] });
  });

  it("MC V-06a converts flow edges and the process variant; MC V-06d maps overview depth and alternatives", () => {
    const blocks = content.blocks.map((block) => {
      if (block.type === "flow") return { ...block, edges: [{ from: "n1", to: "n1", label: "Segue" }] };
      if (block.type === "comparison") return { ...block, depth: "overview" as const, scenarios: [{ ...block.scenarios[0], verdict: "neutral" as const }, { ...block.scenarios[1], verdict: "neutral" as const }] as typeof block.scenarios };
      return block;
    });
    const converted = convertLegacyExperience({ ...content, blocks }, report);
    expect(converted.content.sections[2]?.modules[0]).toMatchObject({ type: "journey", variant: "process", edges: [{ from: "n1", to: "n1", label: "Segue" }] });
    expect(converted.content.sections[4]?.modules[0]).toMatchObject({ type: "comparison", axis: "alternatives", depth: "essential" });
  });
});
