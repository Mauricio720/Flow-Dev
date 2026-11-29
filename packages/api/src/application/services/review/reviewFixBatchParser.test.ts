import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseFixBatches } from "./reviewFixBatchParser";

const publicReport = readFileSync(new URL("./__fixtures__/publicacao-review-001.md", import.meta.url), "utf8");
const directReport = readFileSync(new URL("./__fixtures__/direct-review-003.md", import.meta.url), "utf8");
const legacyReport = readFileSync(new URL("./__fixtures__/legacy-review-001.md", import.meta.url), "utf8");
const HEADER = "| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |\n| --- | --- | --- | --- | --- | --- |";
function report(rows: string[]) { return `## Prompt de correção\n\n${HEADER}\n${rows.join("\n")}`; }
function row(number: string, type = "backend", complexity = "high", findings = "achado", dependencies = "—") { return `| ${number} | ${type} | ${complexity} | ${findings} | task_01 | ${dependencies} |`; }

describe("parseFixBatches", () => {
  it("V-01a reads the real report in table order with type, complexity, and dependencies", () => {
    const result = parseFixBatches(publicReport);
    expect(result).toMatchObject({ readable: true, batches: [{ position: 1, number: 1, label: "backend", complexity: "high" }, { position: 2, number: 2, label: "backend", complexity: "medium" }, { position: 3, number: 3, label: "refactor", complexity: "low", dependsOn: [1] }] });
  });
  it("V-01b moves a forward dependency before its dependent batch", () => {
    expect(parseFixBatches(report([row("1"), row("2", "test", "low", "a", "3"), row("3", "docs")]))).toMatchObject({ readable: true, batches: [{ number: 1 }, { number: 3 }, { number: 2, dependsOn: [3] }] });
  });
  it.each([[row("1", "backend", "high", "a", "2"), row("2", "backend", "high", "b", "1")], [row("1", "backend", "high", "a", "9")]])("V-01c/d rejects cyclic or missing dependencies", (...rows) => {
    expect(parseFixBatches(report(rows as string[])).readable).toBe(false);
  });
  it("V-01e rejects duplicate and zero batch numbers", () => {
    expect(parseFixBatches(report([row("1"), row("1")])).readable).toBe(false);
    expect(parseFixBatches(report([row("0")])).readable).toBe(false);
  });
  it.each([row("1", "back end"), row("1", "1api"), row("1", "a".repeat(33)), row("1", "backend", "huge")])("V-01f rejects malformed type or complexity: %s", (invalid) => {
    expect(parseFixBatches(report([invalid])).readable).toBe(false);
  });
  it("V-01g enforces the batch limit and reads legacy and single-batch reports", () => {
    expect(parseFixBatches(report(Array.from({ length: 31 }, (_, index) => row(String(index + 1))))).readable).toBe(false);
    expect(parseFixBatches(report(Array.from({ length: 30 }, (_, index) => row(String(index + 1))))).readable).toBe(true);
    expect(parseFixBatches(legacyReport).readable).toBe(false);
    expect(parseFixBatches(directReport)).toMatchObject({ readable: true, batches: [{ number: 1, label: "refactor" }] });
  });
  it("V-01h normalizes type case and empty complexity", () => {
    expect(parseFixBatches(report([row("1", "Backend", "—")]))).toMatchObject({ readable: true, batches: [{ label: "backend", complexity: null }] });
  });
  it("V-01i returns report findings literally and truncates them at 200 characters", () => {
    const findings = `$(rm -rf) ../ ${"x".repeat(240)}`;
    const result = parseFixBatches(report([row("1", "backend", "high", findings)]));
    expect(result).toMatchObject({ readable: true, batches: [{ findings: findings.slice(0, 200) }] });
  });
});
