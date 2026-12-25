import { describe, expect, it } from "vitest";
import type { Module } from "../contract/module";
import type { Section } from "../contract/content";
import { checkLinks } from "./checkLinks";
import { checkSimulationLinks } from "./checkSimulationLinks";

const base = { id: "m1", questionId: "q1", title: "Módulo", unitIds: ["u1"], emphasis: "standard" as const, depth: "essential" as const };
const outcome = { title: "Resultado", detail: "Detalhe", highlights: [], unitIds: ["u1"] };

describe("composition links", () => {
  it("MC V-03e rejects missing nodes, steps, conditions, frames, and highlighted code lines", () => {
    const map: Module = { ...base, type: "map", arrangement: "layers", regions: [], nodes: [{ id: "n1", label: "Nó", detail: "D", sense: "source", regionId: null, unitIds: ["u1"] }], edges: [{ from: "n1", to: "missing", label: null, conditional: false, unitIds: ["u1"] }] };
    const journey: Module = { ...base, type: "journey", variant: "process", steps: [{ id: "s1", label: "Passo", detail: "D", sense: "source", inputs: [], outputs: [], unitIds: ["u1"] }], edges: [{ from: "s1", to: "missing", label: null }], scenarios: [{ id: "c1", label: "Caso", stepIds: ["missing"], unitIds: ["u1"] }] };
    const simulation: Module = { ...base, type: "simulation", mapId: null, match: "first", conditions: [{ id: "c1", label: "Condição", multiple: false, options: [{ id: "o1", label: "Sim" }, { id: "o2", label: "Não" }] }], rules: [{ id: "r1", when: [{ conditionId: "c1", optionId: "missing" }], outcome, unitIds: ["u1"] }], fallback: null };
    const storyboard: Module = { ...base, type: "storyboard", frames: [{ id: "f1", title: "Quadro", actor: "Pessoa", action: "Ação", observable: "Estado", elements: [], criteriaUnitIds: ["u1"], unitIds: ["u1"], next: [{ frameId: "missing", label: "Depois" }] }] };
    const code: Module = { ...base, type: "code", pane: { title: "Código", verdict: "neutral", body: null, unitIds: ["u1"], code: null }, aspects: [{ id: "a1", label: "Linha", explanation: "Evidência", unitIds: ["u1"], marks: [{ pane: 0, lines: [1] }] }] };
    expect([map, journey, simulation, storyboard, code].map(checkLinks)).toEqual([false, false, false, false, false]);
  });

  it("MC V-03f requires simulation maps in the same section and all highlighted nodes to exist", () => {
    const map: Module = { ...base, type: "map", arrangement: "hub", regions: [], nodes: [{ id: "n1", label: "Nó", detail: "D", sense: "source", regionId: null, unitIds: ["u1"] }], edges: [] };
    const simulation: Module = { ...base, id: "sim", type: "simulation", mapId: "map", match: "first", conditions: [{ id: "c1", label: "Condição", multiple: false, options: [{ id: "o1", label: "Sim" }, { id: "o2", label: "Não" }] }], rules: [{ id: "r1", when: [{ conditionId: "c1", optionId: "o1" }], outcome: { ...outcome, highlights: ["missing"] }, unitIds: ["u1"] }], fallback: null };
    const section = (modules: Module[]): Section => ({ id: "s1", title: null, opening: false, layout: "wide", modules });
    expect(checkSimulationLinks(simulation, section([map, simulation]))).toBe(false);
    expect(checkSimulationLinks(simulation, section([simulation]))).toBe(false);
  });

  it("MC V-03e checks comparison panes, map regions and journey scenarios", () => {
    const comparison: Module = { ...base, type: "comparison", axis: "alternatives", panes: [{ title: "A", verdict: "neutral", body: null, unitIds: ["u1"], code: null }, { title: "B", verdict: "neutral", body: null, unitIds: ["u1"], code: null }], aspects: [{ id: "a", label: "Aspecto", explanation: "Detalhe", unitIds: ["u1"], marks: [{ pane: 2, lines: [] }] }] };
    const map: Module = { ...base, type: "map", arrangement: "layers", regions: [{ id: "r1", label: "Região", sense: "source" }], nodes: [{ id: "n1", label: "Nó", detail: "D", sense: "source", regionId: "missing", unitIds: ["u1"] }], edges: [] };
    const journey: Module = { ...base, type: "journey", variant: "process", steps: [{ id: "s1", label: "Passo", detail: "D", sense: "source", inputs: [], outputs: [], unitIds: ["u1"] }], edges: [], scenarios: [{ id: "c1", label: "Caso", stepIds: ["missing"], unitIds: ["u1"] }] };
    expect([comparison, map, journey].map(checkLinks)).toEqual([false, false, false]);
  });
});
