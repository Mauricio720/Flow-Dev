import { describe, expect, it } from "vitest";
import { experienceJsonSchema, parseExperienceContent } from "./experienceSchema";

const unit = { id: "u1", role: null, statement: "Roda a verificação.", kind: "rule", force: "obligation", conditions: [], exceptions: [], basis: "explicit", evidence: [{ path: "AGENTS.md", excerpt: "Rode a verificação." }] };
const common = { id: "b1", depth: "overview", title: "Resumo", unitIds: ["u1"] };
const block = { ...common, type: "text", body: "Roda a verificação." };
const illustration = (key: string) => ({ ...common, id: key, title: key, type: "illustration", key, purpose: "Explain", scene: "A diagram." });
const flow = (nodes: unknown[]) => ({ ...common, type: "flow", nodes, edges: [] });
const simulation = (conditions: unknown[], rules: unknown[]) => ({ ...common, type: "simulation", conditions, rules, fallback: { title: "Other", detail: "Other", unitIds: ["u1"] } });

describe("experience schema", () => {
  it("aceita limites permitidos e recusa excesso, ids repetidos e referências inválidas", () => {
    expect(parseExperienceContent({ version: 1, units: [unit], blocks: [block] })?.units).toHaveLength(1);
    expect(parseExperienceContent({ version: 1, units: Array.from({ length: 61 }, (_, index) => ({ ...unit, id: `u${index}` })), blocks: [] })).toBeNull();
    expect(parseExperienceContent({ version: 1, units: [unit, unit], blocks: [] })).toBeNull();
    expect(parseExperienceContent({ version: 1, units: [unit], blocks: [{ ...block, unitIds: ["absent"] }] })).toBeNull();
  });

  it("emite schema raiz objeto sem composição incompatível e com objetos estritos", () => {
    const schema = experienceJsonSchema() as { type: string; oneOf?: unknown; allOf?: unknown; prefixItems?: unknown; properties: Record<string, unknown>; required: string[]; additionalProperties: boolean };
    expect(schema.type).toBe("object");
    expect(schema.oneOf).toBeUndefined();
    expect(schema.allOf).toBeUndefined();
    expect(schema.prefixItems).toBeUndefined();
    expect(schema.required).toEqual(["version", "units", "blocks"]);
    expect(schema.additionalProperties).toBe(false);
    const visit = (value: unknown) => {
      if (!value || typeof value !== "object") return;
      const node = value as Record<string, unknown>;
      expect(node.oneOf).toBeUndefined();
      expect(node.allOf).toBeUndefined();
      expect(node.prefixItems).toBeUndefined();
      if (node.type === "object") {
        expect(node.additionalProperties).toBe(false);
        expect(node.required).toEqual(Object.keys(node.properties as object));
      }
      Object.values(node).forEach(visit);
    };
    visit(schema);
  });

  it("accepts every §15 limit and rejects values beyond each limit", () => {
    const options = Array.from({ length: 4 }, (_, index) => ({ id: `o${index}`, label: `Option ${index}` }));
    const conditions = Array.from({ length: 5 }, (_, index) => ({ id: `c${index}`, label: `Condition ${index}`, options }));
    const rules = Array.from({ length: 12 }, (_, index) => ({ id: `r${index}`, when: [{ conditionId: "c0", optionId: "o0" }], outcome: { title: "Outcome", detail: "Detail", unitIds: ["u1"] }, unitIds: ["u1"] }));
    const nodes = Array.from({ length: 20 }, (_, index) => ({ id: `n${index}`, label: "Node", detail: "Detail", inputs: [], outputs: [], unitIds: ["u1"] }));
    const limits = { version: 1, units: Array.from({ length: 60 }, (_, index) => ({ ...unit, id: `u${index}` })), blocks: [flow(nodes), simulation(conditions, rules), illustration("a"), illustration("b"), ...Array.from({ length: 8 }, (_, index) => ({ ...block, id: `b${index}` }))] };
    expect(parseExperienceContent(limits)).not.toBeNull();
    expect(parseExperienceContent({ ...limits, units: [...limits.units, { ...unit, id: "extra" }] })).toBeNull();
    expect(parseExperienceContent({ ...limits, blocks: [...limits.blocks, { ...block, id: "extra" }] })).toBeNull();
    expect(parseExperienceContent({ ...limits, blocks: [flow([...nodes, { ...nodes[0], id: "extra" }])] })).toBeNull();
    expect(parseExperienceContent({ ...limits, blocks: [simulation([...conditions, { ...conditions[0], id: "extra" }], rules)] })).toBeNull();
    expect(parseExperienceContent({ ...limits, blocks: [simulation(conditions.map((condition) => ({ ...condition, options: [...options, { id: "extra", label: "Extra" }] })), rules)] })).toBeNull();
    expect(parseExperienceContent({ ...limits, blocks: [simulation(conditions, [...rules, { ...rules[0], id: "extra" }])] })).toBeNull();
    expect(parseExperienceContent({ ...limits, blocks: [illustration("a"), illustration("b"), illustration("c")] })?.blocks).toHaveLength(3);
    expect(parseExperienceContent({ ...limits, units: [{ ...unit, evidence: [{ path: "AGENTS.md", excerpt: "x".repeat(601) }] }] })).toBeNull();
  });

  it("rejects duplicate illustration keys", () => {
    expect(parseExperienceContent({ version: 1, units: [unit], blocks: [illustration("same"), illustration("same")] })).toBeNull();
  });
});
