import { afterEach, describe, expect, it } from "vitest";
import { MapReconciliationService } from "../src/application/services/map-reconciliation/mapReconciliationService";
import { DrizzleMapReconciliationDao } from "../src/infra/database/dao/map-reconciliation/drizzleMapReconciliationDao";
import { taskMapProposals } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { mapReconciliationWorld } from "./map-reconciliation-support";

afterEach(closeTaskFixture);

type StoredProposal = { linkId: string; outcome: string | null; removal?: unknown };
type Decision = { linkId: string; version: number; decision: "accepted" | "rejected" | "unchanged"; reason?: string | null; listHash?: string | null };

describe("map reconciliation decisions", () => {
  it("allows changing the decision and rejects an old proposal version", async () => {
    const { setup, links } = await mapReconciliationWorld();
    const service = await serviceFor(setup, { linkId: links[0]!.id, outcome: "changed" });
    const accepted = await service.decide(input(setup, { linkId: links[0]!.id, version: 1, decision: "accepted" }));
    const rejected = await service.decide(input(setup, { linkId: links[0]!.id, version: accepted.version, decision: "rejected", reason: "Não concordo" }));
    expect(rejected).toMatchObject({ decision: "rejected", decisionReason: "Não concordo", version: 3 });
    await expect(service.decide(input(setup, { linkId: links[0]!.id, version: 1, decision: "accepted" }))).rejects.toMatchObject({ code: "map_decision_conflict" });
  });
  it("validates manual reasons at one and five hundred characters", async () => {
    const { setup, links } = await mapReconciliationWorld();
    const service = await serviceFor(setup, { linkId: links[0]!.id, outcome: "changed" });
    await expect(service.decide(input(setup, { linkId: links[0]!.id, version: 1, decision: "rejected", reason: " " }))).rejects.toMatchObject({ code: "map_decision_invalid" });
    const accepted = await service.decide(input(setup, { linkId: links[0]!.id, version: 1, decision: "rejected", reason: "x".repeat(500) }));
    expect(accepted.decisionReason).toHaveLength(500);
  });
  it("allows manual unchanged only without a valid proposal", async () => {
    const { setup, links } = await mapReconciliationWorld();
    const service = await serviceFor(setup, { linkId: links[0]!.id, outcome: "changed" });
    await expect(service.decide(input(setup, { linkId: links[0]!.id, version: 1, decision: "unchanged", reason: "Ainda igual" }))).rejects.toMatchObject({ code: "map_decision_invalid" });
    await serviceFor(setup, { linkId: links[1]!.id, outcome: null });
    const second = new MapReconciliationService(new DrizzleMapReconciliationDao(setup.database), () => new Date("2027-01-01T00:00:00Z"));
    await expect(second.decide({ ...input(setup, { linkId: links[1]!.id, version: 1, decision: "unchanged", reason: "Conferido" }), codeTree: "tree-a" })).resolves.toMatchObject({ decision: "unchanged" });
  });
  it("requires the confirmed removal hash before accepting a removal", async () => {
    const { setup, links } = await mapReconciliationWorld();
    const service = await serviceFor(setup, { linkId: links[0]!.id, outcome: "removed", removal: { listHash: "hash-a", items: ["item-a"] } });
    await expect(service.decide(input(setup, { linkId: links[0]!.id, version: 1, decision: "accepted", listHash: null }))).rejects.toMatchObject({ code: "map_decision_conflict" });
    await expect(service.decide(input(setup, { linkId: links[0]!.id, version: 1, decision: "accepted", listHash: "hash-b" }))).rejects.toMatchObject({ code: "map_decision_conflict" });
    await expect(service.decide(input(setup, { linkId: links[0]!.id, version: 1, decision: "accepted", listHash: "hash-a" }))).resolves.toMatchObject({ decision: "accepted" });
  });
});

async function serviceFor(setup: Awaited<ReturnType<typeof mapReconciliationWorld>>["setup"], { linkId, outcome, removal = null }: StoredProposal) {
  const dao = new DrizzleMapReconciliationDao(setup.database);
  const reconciliation = await dao.ensureForTree({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a", revisionFrom: 3 });
  await setup.database.insert(taskMapProposals).values({ reconciliationId: reconciliation.id, linkId, outcome, operations: [], itemVersions: {}, explanation: "Proposta", removal });
  return new MapReconciliationService(dao, () => new Date("2027-01-01T00:00:00Z"));
}

function input(setup: Awaited<ReturnType<typeof mapReconciliationWorld>>["setup"], { linkId, version, decision, reason = null, listHash = null }: Decision) {
  return { taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a", linkId, version, decision, reason, listHash, actorId: setup.ownerId };
}
