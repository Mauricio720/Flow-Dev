import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { issueDeletionOperations, mapEntities } from "../src/infra/database/schema";
import { mapLinksFixture, saveLink, storedLinks } from "./map-links-support";

let world: Awaited<ReturnType<typeof mapLinksFixture>> | undefined;
afterEach(async () => { await world?.close(); world = undefined; });

describe("map link edits with PostgreSQL", () => {
  it("links, lists and unlinks an issue imported from GitHub", async () => {
    world = await mapLinksFixture({ imported: true });
    const scope = { projectId: world.project.id, taskId: world.taskId };
    const link = await saveLink(world);
    expect((await world.service.byTask(scope)).items).toMatchObject([{ id: link.id, name: "API" }]);
    await world.service.remove({ ...scope, actorUserId: world.ownerId, linkId: link.id, expectedVersion: 1 });
    expect(await storedLinks(world)).toHaveLength(0);
  });

  it("adds a published issue link at the current map revision", async () => {
    world = await mapLinksFixture();
    const link = await saveLink(world);
    expect(link).toMatchObject({ taskId: world.taskId, entityId: world.entities[0]!.id, operation: "change", version: 1, baseRevision: 6, createdByUserId: world.ownerId });
  });

  it("updates operation and intent while preserving base revision and advancing version", async () => {
    world = await mapLinksFixture();
    const link = await saveLink(world);
    const updated = await world.service.update({ projectId: world.project.id, taskId: world.taskId, actorUserId: world.readerId, linkId: link.id, expectedVersion: 1, target: { kind: "entity", itemId: link.entityId!, operation: "remove", intent: "Remover API" } });
    expect(updated).toMatchObject({ operation: "remove", intent: "Remover API", version: 2, baseRevision: 6, updatedByUserId: world.readerId });
  });

  it("removes one of two links and prevents removal of the last published target", async () => {
    world = await mapLinksFixture({ publishedTarget: true });
    const first = await saveLink(world);
    const second = await saveLink(world, world.entities[1]!.id);
    await world.service.remove({ projectId: world.project.id, taskId: world.taskId, actorUserId: world.ownerId, linkId: first.id, expectedVersion: first.version });
    expect(await storedLinks(world)).toMatchObject([{ id: second.id }]);
    await expect(world.service.remove({ projectId: world.project.id, taskId: world.taskId, actorUserId: world.ownerId, linkId: second.id, expectedVersion: second.version })).rejects.toMatchObject({ reason: "map_link_last" });
  });

  it("allows removal of the last link when publication contained only a proposal", async () => {
    world = await mapLinksFixture({ publishedTarget: true, proposalOnly: true });
    const link = await saveLink(world);
    await world.service.remove({ projectId: world.project.id, taskId: world.taskId, actorUserId: world.ownerId, linkId: link.id, expectedVersion: 1 });
    expect(await storedLinks(world)).toHaveLength(0);
  });

  it("serializes concurrent removal of two links on a published issue", async () => {
    world = await mapLinksFixture({ publishedTarget: true });
    const first = await saveLink(world);
    const second = await saveLink(world, world.entities[1]!.id);
    const results = await Promise.allSettled([world.service.remove({ projectId: world.project.id, taskId: world.taskId, actorUserId: world.ownerId, linkId: first.id, expectedVersion: 1 }), world.service.remove({ projectId: world.project.id, taskId: world.taskId, actorUserId: world.ownerId, linkId: second.id, expectedVersion: 1 })]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((result) => result.status === "rejected")).toMatchObject([{ reason: { reason: "map_link_last" } }]);
    expect(await storedLinks(world)).toHaveLength(1);
  });

  it("allows an imported issue to lose its only link and rejects stale edits", async () => {
    world = await mapLinksFixture();
    const link = await saveLink(world);
    await expect(world.service.update({ projectId: world.project.id, taskId: world.taskId, actorUserId: world.ownerId, linkId: link.id, expectedVersion: 0, target: { kind: "entity", itemId: link.entityId!, operation: "investigate", intent: "Conferir" } })).rejects.toMatchObject({ reason: "map_link_conflict" });
    await world.service.remove({ projectId: world.project.id, taskId: world.taskId, actorUserId: world.ownerId, linkId: link.id, expectedVersion: 1 });
    expect(await storedLinks(world)).toHaveLength(0);
  });

  it("rejects duplicate and removed map targets", async () => {
    world = await mapLinksFixture();
    await saveLink(world);
    await expect(saveLink(world)).rejects.toMatchObject({ reason: "map_link_conflict" });
    await world.database.update(mapEntities).set({ removedAt: new Date() }).where(eq(mapEntities.id, world.entities[1]!.id));
    await expect(saveLink(world, world.entities[1]!.id)).rejects.toMatchObject({ reason: "map_target_invalid" });
  });

  it("V-07i requires publication before adding a draft link", async () => {
    world = await mapLinksFixture({ taskStatus: "draft_ready" });
    await expect(saveLink(world)).rejects.toMatchObject({ reason: "publication_required" });
  });

  it("V-07i refuses every link change while the issue is being deleted", async () => {
    world = await mapLinksFixture();
    const link = await saveLink(world);
    await world.database.insert(issueDeletionOperations).values({ projectId: world.project.id, taskId: world.taskId, repositoryId: "202", repositoryNodeId: "R_202", initiatorUserId: world.ownerId, requestKey: crypto.randomUUID() });
    const scope = { projectId: world.project.id, taskId: world.taskId, actorUserId: world.ownerId };
    const changes = [() => saveLink(world!, world!.entities[1]!.id), () => world!.service.update({ ...scope, linkId: link.id, expectedVersion: 1, target: { kind: "entity", itemId: link.entityId!, operation: "remove", intent: "Remover" } }), () => world!.service.remove({ ...scope, linkId: link.id, expectedVersion: 1 })];
    for (const change of changes) await expect(change()).rejects.toMatchObject({ reason: "deletion_fenced" });
    expect(await storedLinks(world)).toMatchObject([{ id: link.id, version: 1, operation: "change" }]);
    expect((await world.service.byTask(scope)).items).toMatchObject([{ id: link.id }]);
  });
});
