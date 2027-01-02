import { describe, expect, it } from "vitest";
import { MapReconciliationLog } from "./mapReconciliationLog";
import { MapReconciliationService } from "./mapReconciliationService";

const result = { revisionFrom: 3, revisionTo: 4, applied: 1, removed: 0, alreadyConcluded: false, decisions: { accepted: 1, rejected: 2, unchanged: 3 } };
const input = { taskId: "task", projectId: "project", codeTree: "tree", version: 1, actorId: "actor", hostId: "host" };
const record = { reconciliation: { id: "rec", notes: "Banco mudou" }, run: null, proposals: [{ explanation: "API secreta", decisionReason: "Motivo secreto" }] };

function capture(conclude: () => Promise<typeof result>) {
  const lines: unknown[] = [];
  const dao = { async readLatest() { return null; }, conclude, async read() { return record as never; }, async decideProposal() { return null; }, async createRun() { return null; }, async restartOutdated() {} };
  const log = new MapReconciliationLog({ info: (event, fields) => lines.push([event, fields]), error: () => {} });
  return { lines, service: new MapReconciliationService(dao, undefined, log) };
}

describe("MapReconciliationLog", () => {
  it("V-09l records the count per decision and the generated revisions, and nothing else", async () => {
    const { lines, service } = capture(async () => result);
    await service.conclude(input);
    expect(lines).toEqual([["map_reconciliation.concluded", { taskId: "task", actorId: "actor", revisionFrom: 3, revisionTo: 4, applied: 1, removed: 0, decisionsAccepted: 1, decisionsRejected: 2, decisionsUnchanged: 3, alreadyConcluded: false }]]);
  });
  it("records zeros when nothing was decided that way and nothing when the conclusion is refused", async () => {
    const empty = capture(async () => ({ ...result, revisionTo: 3, applied: 0, decisions: { accepted: 0, rejected: 0, unchanged: 0 } }));
    await empty.service.conclude(input);
    expect(empty.lines).toMatchObject([["map_reconciliation.concluded", { decisionsAccepted: 0, decisionsRejected: 0, decisionsUnchanged: 0, applied: 0 }]]);
    const refused = capture(async () => { throw new Error("refused"); });
    await expect(refused.service.conclude(input)).rejects.toThrow("refused");
    expect(refused.lines).toEqual([]);
  });
});
