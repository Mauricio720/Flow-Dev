import { describe, expect, it, vi } from "vitest";
import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import { CaveatsAutoFix, reportHasFixBatches } from "./caveatsAutoFix";

const AT = new Date("2026-12-10T12:00:00Z");
const REPORT_WITH_BATCHES = "---\ntitle: \"Revisão\"\nverdict: APROVADO COM RESSALVAS\nlotes: 2\n---\n";
const REPORT_WITHOUT_BATCHES = "---\nverdict: APROVADO COM RESSALVAS\nlotes: 0\n---\n";

function cycle(overrides: Partial<ReviewCycleRecord> = {}) {
  return { id: "cycle-1", kind: "review", state: "caveats", revision: 7, startedBy: "operator-1", ...overrides } as ReviewCycleRecord;
}

function setup(caveatRounds: number) {
  const dao = { caveatRounds: vi.fn(async () => caveatRounds), requestFix: vi.fn(async () => true) };
  return { dao, autoFix: new CaveatsAutoFix(dao) };
}

describe("reportHasFixBatches", () => {
  it("reads the batch count from the report frontmatter", () => {
    expect(reportHasFixBatches(REPORT_WITH_BATCHES)).toBe(true);
    expect(reportHasFixBatches(REPORT_WITHOUT_BATCHES)).toBe(false);
    expect(reportHasFixBatches("# Revisão sem frontmatter")).toBe(false);
    expect(reportHasFixBatches(null)).toBe(false);
  });
});

describe("CaveatsAutoFix", () => {
  it("asks for the fix on the first review with caveats that has batches", async () => {
    const { dao, autoFix } = setup(1);
    await expect(autoFix.request({ cycle: cycle(), report: REPORT_WITH_BATCHES, at: AT })).resolves.toBe(true);
    expect(dao.requestFix).toHaveBeenCalledWith({ cycleId: "cycle-1", revision: 7, by: "operator-1", at: AT });
  });

  it("leaves the decision to the operator after an earlier round already had caveats", async () => {
    const { dao, autoFix } = setup(2);
    await expect(autoFix.request({ cycle: cycle(), report: REPORT_WITH_BATCHES, at: AT })).resolves.toBe(false);
    expect(dao.requestFix).not.toHaveBeenCalled();
  });

  it("does nothing when the review report has no batch to fix", async () => {
    const { dao, autoFix } = setup(1);
    await expect(autoFix.request({ cycle: cycle(), report: REPORT_WITHOUT_BATCHES, at: AT })).resolves.toBe(false);
    expect(dao.requestFix).not.toHaveBeenCalled();
  });

  it("fixes QA caveats without reading batches", async () => {
    const { dao, autoFix } = setup(1);
    await expect(autoFix.request({ cycle: cycle({ kind: "qa" }), report: "# Relatório de QA", at: AT })).resolves.toBe(true);
    expect(dao.requestFix).toHaveBeenCalledOnce();
  });

  it("ignores cycles that did not stop at caveats", async () => {
    const { dao, autoFix } = setup(1);
    await expect(autoFix.request({ cycle: cycle({ state: "approved" }), report: REPORT_WITH_BATCHES, at: AT })).resolves.toBe(false);
    expect(dao.caveatRounds).not.toHaveBeenCalled();
  });

  it("does not automatically fix caveats when the active round reached its limit", async () => {
    const { dao } = setup(1);
    const autoFix = new CaveatsAutoFix(dao, { roundLimitFor: async () => 1 });
    await expect(autoFix.request({ cycle: cycle({ taskId: "task-1", round: 1 }), report: REPORT_WITH_BATCHES, at: AT })).resolves.toBe(false);
    expect(dao.requestFix).not.toHaveBeenCalled();
  });
});
