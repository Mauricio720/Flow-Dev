import { describe, expect, it } from "vitest";
import { chartModuleSchema } from "./chart";
import { codeModuleSchema } from "./code";
import { comparisonModuleSchema } from "./comparison";
import { illustrationModuleSchema } from "./illustration";
import { tableModuleSchema } from "./table";
import { textModuleSchema } from "./text";

const base = { id: "m1", questionId: "q1", title: "Módulo", unitIds: ["u1"], emphasis: "standard", depth: "essential" };
const pane = { title: "Painel", verdict: "neutral", body: "Texto", unitIds: ["u1"], code: null };

describe("reading modules", () => {
  it("MC V-12b accepts every reading module at the contract limits", () => {
    expect(textModuleSchema.safeParse({ ...base, type: "text", body: "x" })).toHaveProperty("success", true);
    expect(tableModuleSchema.safeParse({ ...base, type: "table", columns: Array(8).fill("Coluna"), rows: Array.from({ length: 30 }, () => ({ cells: [], unitIds: ["u1"] })) })).toHaveProperty("success", true);
    expect(tableModuleSchema.safeParse({ ...base, type: "table", columns: Array(9).fill("Coluna"), rows: [] }).success).toBe(false);
    expect(comparisonModuleSchema.safeParse({ ...base, type: "comparison", axis: "alternatives", panes: [pane, pane], aspects: [] }).success).toBe(true);
    const aspect = { id: "a", label: "Aspecto", explanation: "Explicação", unitIds: ["u1"], marks: [] };
    expect(comparisonModuleSchema.safeParse({ ...base, type: "comparison", axis: "alternatives", panes: [pane, pane], aspects: Array(6).fill(aspect) }).success).toBe(true);
    expect(codeModuleSchema.safeParse({ ...base, type: "code", pane, aspects: Array(6).fill(aspect) }).success).toBe(true);
    expect(codeModuleSchema.safeParse({ ...base, type: "code", pane: { ...pane, code: { language: "ts", lines: Array(40).fill({ text: "x", change: null, note: null }) } }, aspects: [] }).success).toBe(true);
    expect(codeModuleSchema.safeParse({ ...base, type: "code", pane: { ...pane, code: { language: "ts", lines: Array(41).fill({ text: "x", change: null, note: null }) } }, aspects: [] }).success).toBe(false);
    expect(chartModuleSchema.safeParse({ ...base, type: "chart", form: "bars", unit: "itens", total: null, points: Array.from({ length: 12 }, () => ({ label: "Item", value: 1, unitIds: ["u1"] })) }).success).toBe(true);
    expect(illustrationModuleSchema.safeParse({ ...base, type: "illustration", key: "fig", purpose: "Mostrar", scene: "Cena", analogy: Array(4).fill({ element: "A", concept: "B", unitIds: ["u1"] }) }).success).toBe(true);
  });

  it("MC V-12b tests the edge above each reading-module list limit", () => {
    expect(tableModuleSchema.safeParse({ ...base, type: "table", columns: Array(8).fill("C"), rows: Array.from({ length: 31 }, () => ({ cells: [], unitIds: ["u1"] })) }).success).toBe(false);
    expect(codeModuleSchema.safeParse({ ...base, type: "code", pane: { ...pane, code: { language: "ts", lines: Array(41).fill({ text: "x", change: null, note: null }) } }, aspects: [] }).success).toBe(false);
    expect(chartModuleSchema.safeParse({ ...base, type: "chart", form: "bars", unit: "itens", total: null, points: Array(13).fill({ label: "Item", value: 1, unitIds: ["u1"] }) }).success).toBe(false);
    expect(illustrationModuleSchema.safeParse({ ...base, type: "illustration", key: "fig", purpose: "Mostrar", scene: "Cena", analogy: Array(5).fill({ element: "A", concept: "B", unitIds: ["u1"] }) }).success).toBe(false);
    const aspect = { id: "a", label: "Aspecto", explanation: "Explicação", unitIds: ["u1"], marks: [] };
    expect(comparisonModuleSchema.safeParse({ ...base, type: "comparison", axis: "alternatives", panes: [pane, pane], aspects: Array(7).fill(aspect) }).success).toBe(false);
    expect(codeModuleSchema.safeParse({ ...base, type: "code", pane, aspects: Array(7).fill(aspect) }).success).toBe(false);
  });
});
