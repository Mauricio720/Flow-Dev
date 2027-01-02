import { afterEach, describe, expect, it } from "vitest";
import { MapProposalTriggerStep } from "../src/application/services/map-reconciliation/mapProposalTriggerStep";
import { DrizzleMapProposalTriggerDao } from "../src/infra/database/dao/map-reconciliation/drizzleMapProposalTriggerDao";
import { DrizzleMapReconciliationDao } from "../src/infra/database/dao/map-reconciliation/drizzleMapReconciliationDao";
import { eq } from "drizzle-orm";
import { taskMachines, taskMapProposalRuns, taskMapProposals } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { mapReconciliationWorld } from "./map-reconciliation-support";
import { settleMapProposal } from "../src/application/services/map-reconciliation/mapProposalSettlement";
import { MapReconciliationService } from "../src/application/services/map-reconciliation/mapReconciliationService";
import { DrizzleMapDao } from "../src/infra/database/dao/application-map/drizzleMapDao";

afterEach(closeTaskFixture);

type TriggerWorld = { regression: Record<string, unknown>; launched: unknown[]; codeTree?: string; publication?: unknown };

describe("map proposal trigger", () => {
  it("starts one queued run for an accepted regression and retains its agent choice", async () => {
    const { setup } = await mapReconciliationWorld();
    await setup.database.insert(taskMachines).values({ taskId: setup.taskId, hostId: "map-host" });
    const launched: unknown[] = [];
    const step = trigger(setup.database, { regression: { state: "accepted", codeTree: "tree-a", endedAt: new Date("2026-12-30T00:00:00Z"), executeSessionId: crypto.randomUUID(), startedBy: setup.ownerId, executor: { agent: "codex", model: "gpt-6.1", effort: "high" } }, launched });
    await step.run();
    await step.run();
    expect(launched).toHaveLength(1);
    expect(launched[0]).toMatchObject({ agent: "codex", model: "gpt-6.1", effort: "high" });
  });

  it("launches a queued adjustment when every target already has a proposal", async () => {
    const { setup, links } = await mapReconciliationWorld();
    await setup.database.insert(taskMachines).values({ taskId: setup.taskId, hostId: "map-host" });
    const dao = new DrizzleMapReconciliationDao(setup.database);
    const reconciliation = await dao.ensureForTree({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a", revisionFrom: 0 });
    await setup.database.insert(taskMapProposals).values(links.map((link) => ({ reconciliationId: reconciliation.id, linkId: link.id, operations: [], itemVersions: {} })));
    const queued = await dao.createRun({ reconciliationId: reconciliation.id, linkIds: [links[0]!.id], request: "Ajustar", requestKey: crypto.randomUUID(), requestedBy: setup.ownerId, hostId: "map-host", agent: "codex", model: "gpt-6.1", effort: "high" });
    const launched: unknown[] = [];
    const step = trigger(setup.database, { regression: { state: "approved", codeTree: "tree-a", endedAt: new Date("2026-12-30T00:00:00Z"), executeSessionId: crypto.randomUUID(), startedBy: setup.ownerId, executor: { agent: "codex", model: "gpt-6.1", effort: "high" } }, launched });
    await step.run();
    await step.run();
    expect(launched).toHaveLength(1);
    expect(launched[0]).toMatchObject({ run: { id: queued!.id, request: "Ajustar" } });
  });

  it("does not start for stale code or a publication without a newer regression", async () => {
    const { setup } = await mapReconciliationWorld();
    await setup.database.insert(taskMachines).values({ taskId: setup.taskId, hostId: "map-host" });
    const launched: unknown[] = [];
    await trigger(setup.database, { regression: { state: "approved", codeTree: "old-tree", endedAt: new Date("2026-12-30T00:00:00Z"), executeSessionId: crypto.randomUUID(), startedBy: setup.ownerId, executor: { agent: "claude", model: "sonnet", effort: "medium" } }, launched, codeTree: "tree-a" }).run();
    expect(launched).toEqual([]);
  });

  it("keeps an omitted target available for manual decision or retry without automatic sessions", async () => {
    const { setup, links } = await mapReconciliationWorld();
    await setup.database.insert(taskMachines).values({ taskId: setup.taskId, hostId: "map-host" });
    const launched: unknown[] = [];
    const step = trigger(setup.database, { regression: { state: "approved", codeTree: "tree-a", endedAt: new Date("2026-12-30T00:00:00Z"), executeSessionId: crypto.randomUUID(), startedBy: setup.ownerId, executor: { agent: "codex", model: "gpt-6.1", effort: "high" } }, launched });
    await step.run();
    const dao = new DrizzleMapReconciliationDao(setup.database);
    const initial = (await dao.read({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a" }))!;
    const snapshot = (await new DrizzleMapDao(setup.database).snapshot(setup.project.id))!;
    const targets = links.map((link, index) => ({ alias: `t${index + 1}`, kind: "entity" as const, id: link.entityId!, linkId: link.id, operation: "change", intent: link.intent }));
    const references = targets.map((target) => ({ alias: target.alias, kind: target.kind, id: target.id, version: 1 }));
    await settleMapProposal({ runId: initial.run!.id, reconciliationId: initial.reconciliation.id, report: { targets: targets.slice(0, 2).map((target) => ({ target: target.alias, outcome: "unchanged" as const, explanation: "Sem alterações", operations: [] })), notes: [] }, context: { targets, references, snapshot, existingFiles: [] }, previous: [], dao });
    await step.run(); await step.run(); await step.run();
    expect(launched).toHaveLength(1);
    const record = (await dao.read({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a" }))!;
    expect(record.run).toMatchObject({ state: "failed", linkIds: [links[2]!.id], reason: "A proposta não incluiu este alvo." });
    const proposal = record.proposals.find((item) => item.linkId === links[2]!.id)!;
    const service = new MapReconciliationService(dao);
    await expect(service.decide({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a", linkId: proposal.linkId, version: proposal.version, decision: "unchanged", reason: "Sem mudança", actorId: setup.ownerId })).resolves.toMatchObject({ decision: "unchanged" });
    await expect(service.retry({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a", requestKey: crypto.randomUUID(), actorId: setup.ownerId, hostId: "map-host" })).resolves.toMatchObject({ state: "queued", linkIds: [proposal.linkId] });
  });
});

function trigger(database: Awaited<ReturnType<typeof mapReconciliationWorld>>["setup"]["database"], { regression, launched, codeTree = "tree-a", publication = null }: TriggerWorld) {
  const dao = new DrizzleMapReconciliationDao(database);
  return new MapProposalTriggerStep({ triggers: new DrizzleMapProposalTriggerDao(database), reviews: { async findLatestByKind() { return regression as never; } }, publications: { async lastOpenedForTask() { return publication as never; } }, code: { async current() { return codeTree; } } as never, reconciliations: { ensureForTree: (input) => dao.ensureForTree(input), createRun: (input) => dao.createRun(input), read: (input) => dao.read(input), finishRun: (input) => dao.finishRun(input), async attachSession({ id }) { await database.update(taskMapProposalRuns).set({ state: "generating" }).where(eq(taskMapProposalRuns.id, id)); return true; } }, launch: async (input) => { launched.push(input); return crypto.randomUUID(); }, hostId: "map-host" });
}
