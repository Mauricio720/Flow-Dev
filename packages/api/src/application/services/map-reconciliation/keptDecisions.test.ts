import { describe, expect, it } from "vitest";
import type { MapProposalRecord } from "../../database/dao/mapReconciliationDao";
import { REMOVED_FROM_MAP, waitsForNoClick } from "./keptDecisions";

const click = new Date("2026-12-30T10:00:00Z");
const record = (linkId: string, patch: Partial<MapProposalRecord> = {}): MapProposalRecord => ({ id: linkId, reconciliationId: "now", linkId, outcome: "changed", operations: [], itemVersions: {}, removal: null, explanation: null, decision: "accepted", decisionReason: null, decidedBy: "ana", decidedAt: click, settledAt: null, version: 1, ...patch });
const earlier = [record("a", { reconciliationId: "before" }), record("b", { reconciliationId: "before" })];
const removed = record("c", { decision: "unchanged", decisionReason: REMOVED_FROM_MAP, decidedBy: null, decidedAt: new Date() });
const waits = (current: MapProposalRecord[], open = ["a", "b"]) => waitsForNoClick({ current, earlierNewestFirst: earlier }, open);

describe("waitsForNoClick", () => {
  it("needs no click when every decision was kept or comes from a removed item", () => {
    expect(waits([record("a"), record("b")])).toBe(true);
    expect(waits([record("a"), record("b"), removed])).toBe(true);
    expect(waits([removed], [])).toBe(true);
  });
  it("waits when a target has no proposal or no decision", () => {
    expect(waits([record("a")])).toBe(false);
    expect(waits([])).toBe(false);
    expect(waits([record("a"), record("b", { decision: null, decidedBy: null, decidedAt: null })])).toBe(false);
  });
  it("waits for a decision taken by hand in this version", () => {
    const manual = { decision: "unchanged", decisionReason: REMOVED_FROM_MAP, decidedAt: new Date() };
    for (const patch of [{ decidedAt: new Date() }, { decision: "rejected" }, manual, { ...manual, decidedBy: null, decisionReason: "Outro" }]) expect(waits([record("a"), record("b", patch)])).toBe(false);
    expect(waits([record("a"), record("b"), record("d")], ["a", "b", "d"])).toBe(false);
  });
  it("does not ask again for what an earlier conclusion already settled", () => {
    expect(waits([record("a"), record("b", { decidedAt: new Date(), settledAt: new Date() })])).toBe(true);
  });
});
