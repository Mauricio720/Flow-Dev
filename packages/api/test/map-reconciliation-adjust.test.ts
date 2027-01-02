import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { MapReconciliationService } from "../src/application/services/map-reconciliation/mapReconciliationService";
import { DrizzleMapReconciliationDao } from "../src/infra/database/dao/map-reconciliation/drizzleMapReconciliationDao";
import { taskMapProposalRuns, taskMapProposals } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { mapReconciliationWorld } from "./map-reconciliation-support";

afterEach(closeTaskFixture);

type Adjustment = { linkId: string; request: string; requestKey?: string };

describe("map reconciliation adjustment and retry", () => {
  it("creates a single-target run for requests between one and two thousand characters", async () => {
    const { setup, links } = await mapReconciliationWorld();
    const { dao, reconciliation } = await prepared(setup, links[0]!.id);
    const service = new MapReconciliationService(dao);
    const key = crypto.randomUUID();
    const first = await service.adjust(adjustInput(setup, { linkId: links[0]!.id, request: "x", requestKey: key }));
    expect(first).toMatchObject({ linkIds: [links[0]!.id], request: "x", state: "queued" });
    await expect(service.adjust(adjustInput(setup, { linkId: links[0]!.id, request: "x", requestKey: key }))).resolves.toMatchObject({ id: first.id });
    await setup.database.update(taskMapProposalRuns).set({ state: "failed" }).where(eq(taskMapProposalRuns.id, first.id));
    await expect(service.adjust(adjustInput(setup, { linkId: links[0]!.id, request: "x".repeat(2000) })).then((run) => run.request)).resolves.toHaveLength(2000);
  });
  it("rejects empty and over-limit adjustment requests", async () => {
    const { setup, links } = await mapReconciliationWorld();
    const { dao, reconciliation } = await prepared(setup, links[0]!.id);
    const service = new MapReconciliationService(dao);
    await expect(service.adjust(adjustInput(setup, { linkId: links[0]!.id, request: " " }))).rejects.toMatchObject({ code: "map_decision_invalid" });
    await expect(service.adjust(adjustInput(setup, { linkId: links[0]!.id, request: "x".repeat(2001) }))).rejects.toMatchObject({ code: "map_decision_invalid" });
  });
  it("rejects another adjustment while a run is active and retries a failed run once", async () => {
    const { setup, links } = await mapReconciliationWorld();
    const { dao, reconciliation } = await prepared(setup, links[0]!.id);
    const first = await dao.createRun({ reconciliationId: reconciliation.id, linkIds: [links[0]!.id], request: "Ajustar", requestKey: crypto.randomUUID(), requestedBy: setup.ownerId, hostId: "host", agent: "codex", model: "gpt-6.1", effort: "high" });
    const service = new MapReconciliationService(dao);
    await expect(service.adjust(adjustInput(setup, { linkId: links[0]!.id, request: "Outro ajuste" }))).rejects.toMatchObject({ code: "operation_active" });
    await setup.database.update(taskMapProposalRuns).set({ state: "failed", reason: "Falhou" }).where(eq(taskMapProposalRuns.id, first!.id));
    const requestKey = crypto.randomUUID();
    const retried = await service.retry({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a", requestKey, hostId: "new-host", actorId: setup.ownerId });
    expect(retried).toMatchObject({ state: "queued", linkIds: [links[0]!.id], request: "Ajustar", hostId: "new-host" });
    await expect(service.retry({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a", requestKey, hostId: "new-host", actorId: setup.ownerId })).resolves.toMatchObject({ id: retried.id });
  });
});

async function prepared(setup: Awaited<ReturnType<typeof mapReconciliationWorld>>["setup"], linkId: string) {
  const dao = new DrizzleMapReconciliationDao(setup.database);
  const reconciliation = await dao.ensureForTree({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a", revisionFrom: 1 });
  await setup.database.insert(taskMapProposals).values({ reconciliationId: reconciliation.id, linkId, outcome: null, operations: [], itemVersions: {}, explanation: null });
  return { dao, reconciliation };
}

function adjustInput(setup: Awaited<ReturnType<typeof mapReconciliationWorld>>["setup"], { linkId, request, requestKey = crypto.randomUUID() }: Adjustment) {
  return { taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a", linkId, version: 1, request, requestKey, hostId: "host", actorId: setup.ownerId, agent: "codex", model: "gpt-6.1", effort: "high" };
}
