import { describe, expect, it } from "vitest";
import { parseMapProposalReport } from "./mapProposalReport";

const report = (targets: unknown[] = [], notes: string[] = []) => JSON.stringify({ targets, notes });
const operation = { op: "remove", target: "t1" };

describe("parseMapProposalReport", () => {
  it("accepts all outcomes and the operation and note limits", () => {
    const targets = ["created", "changed", "removed", "unchanged"].map((outcome) => ({ target: outcome, outcome, explanation: "Verificado", operations: [] }));
    const parsed = parseMapProposalReport(report([...targets, { target: "t1", outcome: "changed", explanation: "Mudança", operations: Array(60).fill(operation) }], Array(20).fill("x".repeat(300))));
    expect(parsed.ok).toBe(true);
  });

  it("rejects missing, malformed, oversized and over-limit reports in Portuguese", () => {
    expect(parseMapProposalReport(null)).toMatchObject({ ok: false, reason: expect.stringContaining("não foi encontrado") });
    expect(parseMapProposalReport("{")).toMatchObject({ ok: false, reason: expect.stringContaining("JSON válido") });
    expect(parseMapProposalReport(" ".repeat(100 * 1024 + 1))).toMatchObject({ ok: false, reason: expect.stringContaining("100 KB") });
    expect(parseMapProposalReport(report([{ target: "t1", outcome: "changed", explanation: "x", operations: Array(61).fill(operation) }]))).toMatchObject({ ok: false, reason: expect.stringContaining("60 operações") });
    expect(parseMapProposalReport(report([], Array(21).fill("x")))).toMatchObject({ ok: false, reason: expect.stringContaining("20 observações") });
    expect(parseMapProposalReport(report([], ["x".repeat(301)]))).toMatchObject({ ok: false, reason: expect.stringContaining("300 caracteres") });
  });
});
