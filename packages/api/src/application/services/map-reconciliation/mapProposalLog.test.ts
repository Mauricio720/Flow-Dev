import { describe, expect, it } from "vitest";
import type { Operation } from "../../application-map/mapOperations";
import { MapProposalLog } from "./mapProposalLog";
import { MapProposalReadStep } from "./mapProposalReadStep";
import { world } from "./proposalScopeFixtures";
import { parseMapProposalReport } from "../../../infra/map-reconciliation/mapProposalReport";

const run = { id: "run", reconciliationId: "rec", linkIds: null, request: "Propor", sessionId: "session", hostId: "host", revision: 1, createdAt: new Date("2027-01-01T00:00:00Z") };
const change = (target: string): Operation => ({ op: "update_entity", target, set: { technology: "Segredo" }, clear: [] });
const targets = (first: Operation[], second: Operation[] = []) => JSON.stringify({ notes: ["Nota secreta"], targets: [first, second].map((operations, index) => ({ target: `t${index + 1}`, outcome: "changed", explanation: "Explicação secreta", operations })) });

async function attempt(report: string, options: { noContext?: boolean } = {}) {
  const lines: Record<string, unknown>[] = [];
  const log = new MapProposalLog({ info: (_event, fields) => lines.push(fields!), error: () => {} });
  const runs = { async listActiveByHost() { return [run as never]; }, async finishRun() { return true; }, async saveProposals() { return true; } };
  const sessions = { async sessionTurn() { return { status: "waiting", pending: false, lastTurnEndedAt: new Date(), checkoutPath: "/work" } as never; } };
  const context = { async load() { return options.noContext ? null : { scope: world, previous: [] }; } };
  await new MapProposalReadStep({ runs, sessions, controls: { async requestEnd() { return true; } }, files: { async read() { return report; }, async remove() {} }, parse: parseMapProposalReport, context, log, hostId: "host", now: () => new Date("2027-01-01T00:00:02Z") }).run();
  expect(lines).toHaveLength(1);
  expect(JSON.stringify(lines)).not.toMatch(/secret|Segredo|API|Banco/i);
  return lines[0];
}

describe("MapProposalLog", () => {
  it("counts kept and discarded operations, including repeated and out of scope ones", async () => {
    expect(await attempt(targets([change("t1"), change("e1"), change("e3")], [change("t2")]))).toMatchObject({ state: "ready", durationMs: 2000, acceptedOperations: 2, discardedOperations: 2 });
  });
  it("counts an attempt where everything is kept, discarded or empty", async () => {
    expect(await attempt(targets([change("t1")], [change("t2")]))).toMatchObject({ acceptedOperations: 2, discardedOperations: 0 });
    expect(await attempt(targets([change("e3")], [{ op: "restore", target: "t2" }]))).toMatchObject({ acceptedOperations: 0, discardedOperations: 2 });
    expect(await attempt(targets([]))).toMatchObject({ state: "ready", acceptedOperations: 0, discardedOperations: 0 });
  });
  it("counts the operations of a failed attempt", async () => {
    const omitted = JSON.stringify({ notes: [], targets: [{ target: "t1", outcome: "changed", explanation: "x", operations: [change("t1"), change("e3")] }] });
    expect(await attempt(omitted)).toMatchObject({ state: "failed", acceptedOperations: 1, discardedOperations: 1 });
    expect(await attempt(targets([change("t1")]), { noContext: true })).toMatchObject({ state: "failed", acceptedOperations: 0, discardedOperations: 1 });
    expect(await attempt("{")).toMatchObject({ state: "failed", acceptedOperations: 0, discardedOperations: 0 });
  });
});
