import { describe, expect, it } from "vitest";
import type { MapProposalRecord } from "../../database/dao/mapReconciliationDao";
import { MapProposalLog } from "./mapProposalLog";
import { MapProposalReadStep } from "./mapProposalReadStep";
import { world } from "./proposalScopeFixtures";
import { parseMapProposalReport } from "../../../infra/map-reconciliation/mapProposalReport";

const run = { id: "run", reconciliationId: "rec", linkIds: null, request: "Propor", requestedBy: "ana", sessionId: "session", hostId: "host", revision: 1, createdAt: new Date("2027-01-01T00:00:00Z") };
const click = new Date("2026-12-30T10:00:00Z");
const kept = ["link-1", "link-2"].map((linkId) => ({ linkId, decision: "accepted", decidedBy: "ana", decidedAt: click, settledAt: null }) as MapProposalRecord);

async function conclusions(aliases: string[], requestedBy: string | null = "ana") {
  const attempted: unknown[] = [];
  const report = JSON.stringify({ notes: [], targets: aliases.map((target) => ({ target, outcome: "unchanged", explanation: "Igual", operations: [] })) });
  const conclusion = { reconciliation: { id: "rec" } as never, openLinkIds: ["link-1", "link-2"], history: async () => ({ current: kept, earlierNewestFirst: kept }) };
  const runs = { async listActiveByHost() { return [{ ...run, requestedBy } as never]; }, async finishRun() { return true; }, async saveProposals() { return true; } };
  const sessions = { async sessionTurn() { return { status: "waiting", pending: false, lastTurnEndedAt: new Date(), checkoutPath: "/work" } as never; } };
  await new MapProposalReadStep({ runs, sessions, controls: { async requestEnd() { return true; } }, files: { async read() { return report; }, async remove() {} }, parse: parseMapProposalReport, context: { async load() { return { scope: world, previous: [], conclusion }; } }, log: new MapProposalLog({ info() {}, error() {} }), conclusion: { async attempt(input) { attempted.push(input); } }, hostId: "host", now: () => new Date() }).run();
  return attempted.length;
}

describe("MapProposalReadStep automatic conclusion", () => {
  it("concludes after a complete attempt that leaves nothing to click", async () => {
    expect(await conclusions(["t1", "t2"])).toBe(1);
  });
  it("does not conclude when the attempt left a target out, even with kept decisions stored", async () => {
    expect(await conclusions(["t1"])).toBe(0);
    expect(await conclusions([])).toBe(0);
  });
  it("does not conclude without someone who asked for the attempt", async () => {
    expect(await conclusions(["t1", "t2"], null)).toBe(0);
  });
});
