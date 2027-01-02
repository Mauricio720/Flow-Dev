import { afterEach, describe, expect, it } from "vitest";
import { MapProposalReadStep } from "../src/application/services/map-reconciliation/mapProposalReadStep";
import { MapProposalLog } from "../src/application/services/map-reconciliation/mapProposalLog";
import { mapProposalOutcome } from "../src/application/services/map-reconciliation/mapProposalOutcome";
import { MapProposalTriggerStep } from "../src/application/services/map-reconciliation/mapProposalTriggerStep";
import { DrizzleMapProposalTriggerDao } from "../src/infra/database/dao/map-reconciliation/drizzleMapProposalTriggerDao";
import { taskMachines } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { mapReconciliationWorld } from "./map-reconciliation-support";
import type { MapProposalRunRecord } from "../src/application/database/dao/mapReconciliationDao";
import { parseMapProposalReport } from "../src/infra/map-reconciliation/mapProposalReport";

afterEach(closeTaskFixture);

const RUN: MapProposalRunRecord = { id: "00000000-0000-4000-8000-000000000091", reconciliationId: "rec", linkIds: null, request: "", requestKey: null, requestedBy: null, hostId: "old-machine", sessionId: null, agent: "codex", model: "gpt-6.1", effort: "high", state: "queued", reason: null, revision: 1, createdAt: new Date("2026-12-31T23:00:00Z"), updatedAt: new Date("2026-12-31T23:00:00Z") };

describe("map proposal failures", () => {
  it("uses the usage-limit reason and rejects invalid reports without changing proposals", () => {
    const outcome = mapProposalOutcome({ turn: { status: "interrupted", usageLimitNote: { at: new Date("2027-01-01T00:00:00Z"), content: "Limite atingido" } } as never, report: null, startedAt: new Date("2026-12-31T23:00:00Z"), parse: parseMapProposalReport });
    expect(outcome).toEqual({ state: "failed", reason: "Limite atingido" });
  });
  it("fails an unattached run after five minutes and keeps the previous proposal data untouched", async () => {
    const failed: unknown[] = [];
    const saved: unknown[] = [];
    const step = new MapProposalReadStep({ runs: { async listActiveByHost() { return [RUN]; }, async finishRun(input) { failed.push(input); return true; }, async saveProposals(input) { saved.push(input); return true; } }, sessions: { async sessionTurn() { return null; } }, controls: { async requestEnd() {} }, files: { async read() { return null; }, async remove() {} }, parse: parseMapProposalReport, context: { async load() { return null; } }, log: new MapProposalLog({ info() {}, error() {} }), hostId: "old-machine", now: () => new Date("2027-01-01T00:00:01Z") });
    await step.run();
    expect(failed).toEqual([{ id: RUN.id, state: "failed", reason: "Não foi possível abrir a sessão de proposta.", revision: RUN.revision }]);
    expect(saved).toEqual([]);
  });
  it("fails the old-machine run and allows the current machine to create its retry", async () => {
    const { setup, links } = await mapReconciliationWorld();
    await setup.database.insert(taskMachines).values({ taskId: setup.taskId, hostId: "new-machine" });
    const failed: unknown[] = [];
    const launched: unknown[] = [];
    const step = new MapProposalTriggerStep({ triggers: new DrizzleMapProposalTriggerDao(setup.database), reviews: { async findLatestByKind() { return { state: "approved", codeTree: "tree-a", endedAt: new Date("2026-12-31T00:00:00Z"), executeSessionId: "regression-session", startedBy: setup.ownerId, executor: { agent: "codex", model: "gpt-6.1", effort: "high" } } as never; } }, publications: { async lastOpenedForTask() { return null; } }, code: { async current() { return "tree-a"; } } as never, reconciliations: { async ensureForTree() { return { id: "reconciliation" } as never; }, async read() { return { reconciliation: { id: "reconciliation" }, run: RUN, proposals: [] } as never; }, async finishRun(input) { failed.push(input); return true; }, async createRun(input) { return { ...RUN, id: "new-run", hostId: input.hostId, state: "queued" }; }, async attachSession() { return true; } }, launch: async (input) => { launched.push(input); return crypto.randomUUID(); }, hostId: "new-machine" });
    await step.run();
    expect(failed).toMatchObject([{ id: RUN.id, state: "failed", reason: "O trabalho mudou de máquina durante a proposta." }]);
    expect(launched).toHaveLength(1);
  });
  it("does not retry the same failed targets again on the same machine", async () => {
    const { setup, links } = await mapReconciliationWorld();
    await setup.database.insert(taskMachines).values({ taskId: setup.taskId, hostId: "old-machine" });
    const launched: unknown[] = [];
    const step = new MapProposalTriggerStep({ triggers: new DrizzleMapProposalTriggerDao(setup.database), reviews: { async findLatestByKind() { return { state: "accepted", codeTree: "tree-a", endedAt: new Date("2026-12-31T00:00:00Z"), executeSessionId: "regression-session", startedBy: setup.ownerId, executor: { agent: "codex", model: "gpt-6.1", effort: "high" } } as never; } }, publications: { async lastOpenedForTask() { return null; } }, code: { async current() { return "tree-a"; } } as never, reconciliations: { async ensureForTree() { return { id: "reconciliation" } as never; }, async read() { return { reconciliation: { id: "reconciliation" }, run: { ...RUN, hostId: "old-machine", linkIds: links.map((link) => link.id), state: "failed" }, proposals: [] } as never; }, async finishRun() { return true; }, async createRun() { throw new Error("A nova tentativa não deveria ser criada."); }, async attachSession() { return true; } }, launch: async (input) => { launched.push(input); return crypto.randomUUID(); }, hostId: "old-machine" });
    await step.run();
    expect(launched).toEqual([]);
  });
  it("fails an adjustment from another machine even when all targets have proposals", async () => {
    const { setup, links } = await mapReconciliationWorld();
    await setup.database.insert(taskMachines).values({ taskId: setup.taskId, hostId: "new-machine" });
    const failed: unknown[] = [];
    const step = new MapProposalTriggerStep({ triggers: new DrizzleMapProposalTriggerDao(setup.database), reviews: { async findLatestByKind() { return { state: "approved", codeTree: "tree-a", endedAt: new Date("2026-12-31T00:00:00Z"), executeSessionId: "regression-session", startedBy: setup.ownerId, executor: { agent: "codex", model: "gpt-6.1", effort: "high" } } as never; } }, publications: { async lastOpenedForTask() { return null; } }, code: { async current() { return "tree-a"; } } as never, reconciliations: { async ensureForTree() { return { id: "reconciliation" } as never; }, async read() { return { reconciliation: { id: "reconciliation" }, run: { ...RUN, state: "generating", linkIds: [links[0]!.id] }, proposals: links.map((link) => ({ linkId: link.id })) } as never; }, async finishRun(input) { failed.push(input); return true; }, async createRun() { throw new Error("Unexpected automatic retry"); }, async attachSession() { return true; } }, launch: async () => { throw new Error("Unexpected launch"); }, hostId: "new-machine" });
    await step.run();
    expect(failed).toMatchObject([{ id: RUN.id, state: "failed", reason: "O trabalho mudou de máquina durante a proposta." }]);
  });
});
