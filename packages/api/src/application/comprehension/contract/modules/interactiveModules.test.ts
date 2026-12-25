import { describe, expect, it } from "vitest";
import { casesModuleSchema } from "./cases";
import { journeyModuleSchema } from "./journey";
import { mapModuleSchema } from "./map";
import { simulationModuleSchema } from "./simulation";
import { storyboardModuleSchema } from "./storyboard";

const base = { id: "m1", questionId: "q1", title: "Módulo", unitIds: ["u1"], emphasis: "standard", depth: "essential" };
const outcome = { title: "Resultado", detail: "Detalhe", highlights: [], unitIds: ["u1"] };
const step = { id: "s", label: "S", detail: "D", sense: "behavior", inputs: [], outputs: [], unitIds: ["u1"] };

describe("interactive modules", () => {
  it("MC V-12d accepts map, journey, simulation, storyboard, and case limits", () => {
    const regions = Array.from({ length: 6 }, (_, index) => ({ id: `r${index}`, label: "Região", sense: "structure" }));
    const nodes = Array.from({ length: 24 }, (_, index) => ({ id: `n${index}`, label: "Nó", detail: "Detalhe", sense: "behavior", regionId: null, unitIds: ["u1"] }));
    expect(mapModuleSchema.safeParse({ ...base, type: "map", arrangement: "layers", regions, nodes, edges: [] }).success).toBe(true);
    expect(mapModuleSchema.safeParse({ ...base, type: "map", arrangement: "layers", regions: [...regions, { ...regions[0], id: "r6" }], nodes: [], edges: [] }).success).toBe(false);
    expect(journeyModuleSchema.safeParse({ ...base, type: "journey", variant: "process", steps: [{ ...step, id: "s1", label: "Etapa" }], edges: [], scenarios: [] }).success).toBe(true);
    const conditions = [{ id: "c1", label: "Condição", multiple: false, options: Array.from({ length: 6 }, (_, index) => ({ id: `o${index}`, label: "Opção" })) }];
    const rules = Array.from({ length: 16 }, (_, index) => ({ id: `r${index}`, when: [{ conditionId: "c1", optionId: "o0" }], outcome, unitIds: ["u1"] }));
    expect(simulationModuleSchema.safeParse({ ...base, type: "simulation", mapId: null, match: "first", conditions, rules, fallback: null }).success).toBe(true);
    expect(simulationModuleSchema.safeParse({ ...base, type: "simulation", mapId: null, match: "first", conditions: [{ ...conditions[0], multiple: true }], rules: [], fallback: outcome }).success).toBe(false);
    const frame = { id: "f1", title: "Quadro", actor: "Pessoa", action: "Age", observable: "Resultado", elements: [], criteriaUnitIds: ["u1"], unitIds: ["u1"], next: [] };
    expect(storyboardModuleSchema.safeParse({ ...base, type: "storyboard", frames: Array(8).fill(frame) }).success).toBe(true);
    expect(casesModuleSchema.safeParse({ ...base, type: "cases", items: Array.from({ length: 30 }, (_, index) => ({ id: `c${index}`, title: "Caso", mainUnitId: "u1", expected: null, observed: null, impact: null, unitIds: ["u1"] })) }).success).toBe(true);
  });

  it("MC V-12d rejects one above map, journey, simulation, storyboard and case limits", () => {
    const node = { id: "n", label: "N", detail: "D", sense: "behavior", regionId: null, unitIds: ["u1"] };
    expect(mapModuleSchema.safeParse({ ...base, type: "map", arrangement: "layers", regions: [], nodes: Array(25).fill(node), edges: [] }).success).toBe(false);
    expect(journeyModuleSchema.safeParse({ ...base, type: "journey", variant: "process", steps: Array.from({ length: 21 }, (_, index) => ({ ...step, id: `s${index}` })), edges: [], scenarios: [] }).success).toBe(false);
    const condition = { id: "c", label: "C", multiple: false, options: [{ id: "a", label: "A" }, { id: "b", label: "B" }] };
    expect(simulationModuleSchema.safeParse({ ...base, type: "simulation", mapId: null, match: "first", conditions: Array(6).fill(condition), rules: [], fallback: outcome }).success).toBe(false);
    const frame = { id: "f", title: "T", actor: "A", action: "A", observable: "O", elements: [], criteriaUnitIds: ["u1"], unitIds: ["u1"], next: [] };
    expect(storyboardModuleSchema.safeParse({ ...base, type: "storyboard", frames: Array(9).fill(frame) }).success).toBe(false);
    const item = { id: "c", title: "T", mainUnitId: "u1", expected: null, observed: null, impact: null, unitIds: ["u1"] };
    expect(casesModuleSchema.safeParse({ ...base, type: "cases", items: Array(31).fill(item) }).success).toBe(false);
    const edge = { from: "n", to: "n", label: null, conditional: false, unitIds: ["u1"] };
    const edgeNode = { id: "n", label: "N", detail: "D", sense: "behavior", regionId: null, unitIds: ["u1"] };
    expect(mapModuleSchema.safeParse({ ...base, type: "map", arrangement: "layers", regions: [], nodes: [edgeNode], edges: Array(40).fill(edge) }).success).toBe(true);
    expect(mapModuleSchema.safeParse({ ...base, type: "map", arrangement: "layers", regions: [], nodes: [edgeNode], edges: Array(41).fill(edge) }).success).toBe(false);
  });

  it("MC V-12d tests journey edge and scenario limits", () => {
    const journey = (edges: number, scenarios: number) => journeyModuleSchema.safeParse({ ...base, type: "journey", variant: "process", steps: [step], edges: Array.from({ length: edges }, () => ({ from: "s", to: "s", label: null })), scenarios: Array.from({ length: scenarios }, (_, index) => ({ id: `c${index}`, label: "Caso", stepIds: ["s"], unitIds: ["u1"] })) }).success;
    expect(journey(40, 5)).toBe(true);
    expect(journey(41, 5)).toBe(false);
    expect(journey(40, 6)).toBe(false);
  });

  it("MC V-12d tests simulation option and rule limits", () => {
    const simulationCondition = { id: "c", label: "C", multiple: false, options: Array.from({ length: 6 }, (_, index) => ({ id: `o${index}`, label: "O" })) };
    const rule = { id: "r", when: [{ conditionId: "c", optionId: "o0" }], outcome, unitIds: ["u1"] };
    const simulation = (options: number, rules: number) => simulationModuleSchema.safeParse({ ...base, type: "simulation", mapId: null, match: "first", conditions: [{ ...simulationCondition, options: Array.from({ length: options }, (_, index) => ({ id: `o${index}`, label: "O" })) }], rules: Array.from({ length: rules }, (_, index) => ({ ...rule, id: `r${index}` })), fallback: outcome }).success;
    expect(simulation(6, 16)).toBe(true);
    expect(simulation(7, 16)).toBe(false);
    expect(simulation(6, 17)).toBe(false);
  });

  it("MC V-12d tests storyboard element limits", () => {
    const frameWithElements = { id: "f", title: "T", actor: "A", action: "A", observable: "O", elements: Array.from({ length: 8 }, () => ({ kind: "text", label: "Texto", emphasized: false })), criteriaUnitIds: ["u1"], unitIds: ["u1"], next: [] };
    expect(storyboardModuleSchema.safeParse({ ...base, type: "storyboard", frames: [frameWithElements] }).success).toBe(true);
    expect(storyboardModuleSchema.safeParse({ ...base, type: "storyboard", frames: [{ ...frameWithElements, elements: [...frameWithElements.elements, { kind: "text", label: "A mais", emphasized: false }] }] }).success).toBe(false);
  });
});
