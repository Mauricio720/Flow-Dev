import { describe, expect, it } from "vitest";
import type { UnitV2 } from "../contract/unit";
import type { Module } from "../contract/module";
import { checkNumbers } from "./checkNumbers";

const unit: UnitV2 = { id: "u1", role: null, statement: "Total 1.234,5 itens.", kind: "result", force: null, conditions: [], exceptions: [], basis: "explicit", evidence: [{ path: "report.md", excerpt: "Total 1.234,5 itens." }], severity: null, state: null };
const chart: Module = { id: "chart", questionId: "q1", title: "Dados", unitIds: ["u1"], emphasis: "standard", depth: "essential", type: "chart", form: "bars", unit: "itens", total: null, points: [{ label: "Total", value: 1234.5, unitIds: ["u1"] }] };

describe("checkNumbers", () => {
  it("MC V-03h accepts a value written with Brazilian number separators", () => {
    expect(chart.type === "chart" && checkNumbers(chart, [unit])).toBe(true);
  });

  it("MC V-03h rejects values calculated by the AI when evidence contains no matching number", () => {
    expect(chart.type === "chart" && checkNumbers({ ...chart, points: [{ ...chart.points[0]!, value: 999 } ] }, [unit])).toBe(false);
  });

  it.each([
    ["1,5", 1.5],
    ["99,9%", 99.9],
    ["1.234,5", 1234.5],
    ["1,234.5", 1234.5],
    ["1.234.567,8", 1234567.8],
  ] as const)("MC V-03h compares %s by numeric value", (excerpt, value) => {
    const evidence = { ...unit, evidence: [{ path: "report.md", excerpt }] };
    expect(checkNumbers({ ...chart, points: [{ label: "Valor", value, unitIds: ["u1"] }] }, [evidence])).toBe(true);
  });

  it.each([["1,5", 15], ["99,9%", 999], ["1.234,5", 12345]] as const)("MC V-03h rejects a different value inferred from %s", (excerpt, value) => {
    const evidence = { ...unit, evidence: [{ path: "report.md", excerpt }] };
    expect(checkNumbers({ ...chart, points: [{ label: "Valor", value, unitIds: ["u1"] }] }, [evidence])).toBe(false);
  });

  it("MC V-03h rejects an AI-calculated sum and percentage even when their operands are present", () => {
    const evidence = { ...unit, evidence: [{ path: "report.md", excerpt: "A equipe viu 2 de 5 casos." }] };
    expect(checkNumbers({ ...chart, total: { value: 7, unitIds: ["u1"] }, points: [] }, [evidence])).toBe(false);
    expect(checkNumbers({ ...chart, points: [{ label: "Percentual", value: 40, unitIds: ["u1"] }] }, [evidence])).toBe(false);
  });

  it.each([["0,125", 0.125], ["0.125", 0.125], ["00,125", 0.125]] as const)("MC V-03h reads leading-zero decimal %s as %s", (excerpt, value) => {
    const evidence = { ...unit, evidence: [{ path: "report.md", excerpt }] };
    expect(checkNumbers({ ...chart, points: [{ label: "Valor", value, unitIds: ["u1"] }] }, [evidence])).toBe(true);
    expect(checkNumbers({ ...chart, points: [{ label: "Valor", value: 125, unitIds: ["u1"] }] }, [evidence])).toBe(false);
  });

  it("MC V-03h keeps a three-digit group as thousands when it does not start with zero", () => {
    const evidence = { ...unit, evidence: [{ path: "report.md", excerpt: "1.234" }] };
    expect(checkNumbers({ ...chart, points: [{ label: "Valor", value: 1234, unitIds: ["u1"] }] }, [evidence])).toBe(true);
    expect(checkNumbers({ ...chart, points: [{ label: "Valor", value: 1.234, unitIds: ["u1"] }] }, [evidence])).toBe(false);
  });
});
