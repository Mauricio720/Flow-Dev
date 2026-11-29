import { describe, expect, it } from "vitest";
import type { ReviewFixBatchRow } from "../../database/dao/reviewFixBatchDao";
import { roundBatches, stepBatch } from "./reviewBatchView";

const DEFAULT = { agent: "codex" as const, model: "gpt-5", effort: "high" };
const BACKEND = { agent: "claude" as const, model: "opus", effort: "max" };
const FIXES = { default: DEFAULT, byType: [{ type: "backend" as const, choice: BACKEND }] };

function row(overrides: Partial<ReviewFixBatchRow>): ReviewFixBatchRow {
  return { id: "batch", round: 1, position: 1, number: 1, label: "backend", complexity: "medium", findings: "Achado", state: "pending", sessionId: null, startedAt: null, finishedAt: null, ...overrides };
}

const ROWS = [
  row({ position: 1, number: 1, state: "done", sessionId: "s-backend" }),
  row({ position: 2, number: 2, state: "running", sessionId: "s-backend", complexity: "high", findings: "Falta validar" }),
  row({ position: 3, number: 3, label: "refactor", state: "pending", complexity: null }),
];

describe("review batch view", () => {
  it("V-12a maps each batch with its state and resolved choice", () => {
    expect(roundBatches({ rows: ROWS, cycleState: "executing", fixes: FIXES, round: 1 })).toEqual([
      { position: 1, number: 1, label: "backend", complexity: "medium", findings: "Achado", choice: BACKEND, state: "done", sessionId: "s-backend" },
      { position: 2, number: 2, label: "backend", complexity: "high", findings: "Falta validar", choice: BACKEND, state: "running", sessionId: "s-backend" },
      { position: 3, number: 3, label: "refactor", complexity: null, findings: "Achado", choice: DEFAULT, state: "pending", sessionId: null },
    ]);
  });

  it("V-12a shows the running batch as failed when the cycle failed and keeps skipped batches", () => {
    const rows = [row({ position: 1, state: "running" }), row({ position: 2, number: 2, state: "skipped" })];
    expect(roundBatches({ rows, cycleState: "failed", fixes: FIXES, round: 1 }).map((batch) => batch.state)).toEqual(["failed", "skipped"]);
  });

  it("V-12a keeps only the batches of the requested round", () => {
    const rows = [row({ round: 1, number: 1 }), row({ round: 2, number: 7 })];
    expect(roundBatches({ rows, cycleState: "executing", fixes: FIXES, round: 2 }).map((batch) => batch.number)).toEqual([7]);
  });

  it("V-12a describes the running batch as the current step", () => {
    expect(stepBatch({ rows: ROWS, fixes: FIXES })).toEqual({ position: 2, total: 3, number: 2, label: "backend", agent: "claude" });
  });

  it("V-12a has no current batch for a legacy cycle", () => {
    expect(stepBatch({ rows: [], fixes: FIXES })).toBeNull();
    expect(roundBatches({ rows: [], cycleState: "executing", fixes: FIXES, round: 1 })).toEqual([]);
  });

  it("V-12b describes the whole report with the default choice", () => {
    const rows = [row({ number: null, label: "(padrão)", complexity: null, state: "running" })];
    expect(stepBatch({ rows, fixes: FIXES })).toEqual({ position: 1, total: 1, number: null, label: "(padrão)", agent: "codex" });
    expect(roundBatches({ rows, cycleState: "executing", fixes: FIXES, round: 1 })[0]?.choice).toEqual(DEFAULT);
  });
});
