import { describe, expect, it } from "vitest";
import { MapProposalReadStep } from "../src/application/services/map-reconciliation/mapProposalReadStep";
import { MapProposalLog } from "../src/application/services/map-reconciliation/mapProposalLog";
import type { MapProposalRunRecord } from "../src/application/database/dao/mapReconciliationDao";
import type { MapSnapshot } from "../src/application/application-map/mapTypes";
import { parseMapProposalReport } from "../src/infra/map-reconciliation/mapProposalReport";

const run: MapProposalRunRecord = { id: "00000000-0000-4000-8000-000000000091", reconciliationId: "rec-1", linkIds: ["link-1"], request: "Proponha", requestKey: null, requestedBy: null, hostId: "host", sessionId: "session-1", agent: "codex", model: "gpt-6.1", effort: "high", state: "generating", reason: null, revision: 2, createdAt: new Date("2026-12-30T00:00:00Z"), updatedAt: new Date("2026-12-30T00:00:00Z") };
const snapshot: MapSnapshot = { revision: 3, layout: 1, entities: [{ id: "entity-1", parentId: null, type: "backend", name: "API", technology: "Node", responsibility: null, state: "identified", codeRefs: [], version: 2, removedAt: null }], connections: [], positions: [] };

describe("MapProposalReadStep", () => {
  it("stores only the reported target proposal, ends the session and removes its report", async () => {
    const saved: unknown[] = [];
    const removed: string[] = [];
    const ended: string[] = [];
    const step = new MapProposalReadStep({ runs: { async listActiveByHost() { return [run]; }, async finishRun() { return true; }, async saveProposals(input) { saved.push(input); return true; } }, sessions: { async sessionTurn() { return { status: "waiting", pending: false, lastTurnEndedAt: new Date(), checkoutPath: "/work", taskId: "task", projectId: "project" } as never; } }, controls: { async requestEnd(id) { ended.push(id); } }, files: { async read() { return JSON.stringify({ targets: [{ target: "t1", outcome: "changed", explanation: "Node para Rust", operations: [{ op: "update_entity", target: "t1", set: { technology: "Rust" }, clear: [] }] }], notes: ["Arquivo novo fora do alvo"] }); }, async remove(input) { removed.push(input.runId); } }, parse: parseMapProposalReport, context: { async load() { return { scope: { targets: [{ alias: "t1", kind: "entity", id: "entity-1", linkId: "link-1", operation: "change", intent: "Atualizar API" }, { alias: "t2", kind: "entity", id: "entity-2", linkId: "link-2", operation: "change", intent: "Atualizar banco" }], references: [{ alias: "t1", kind: "entity", id: "entity-1", version: 2 }, { alias: "t2", kind: "entity", id: "entity-2", version: 1 }], snapshot, existingFiles: [] }, previous: [] }; } }, log: new MapProposalLog({ info() {}, error() {} }), hostId: "host", now: () => new Date("2027-01-01T00:00:00Z") });
    await step.run();
    expect(saved[0]).toMatchObject({ reconciliationId: "rec-1", proposals: [{ linkId: "link-1", decision: null, operations: [{ op: "update_entity", target: "entity-1" }] }], notes: "Arquivo novo fora do alvo" });
    expect(removed).toEqual([run.id]);
    expect(ended).toEqual([run.sessionId]);
  });
});
