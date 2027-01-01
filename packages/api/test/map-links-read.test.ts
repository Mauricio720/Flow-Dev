import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { mapConnections, mapEntities, taskDraftRevisions, taskMapLinks } from "../src/infra/database/schema";
import "./map-links-read-progress-cases";
import "./map-links-read-volume-cases";
import { seedImportedLink } from "./map-links-imported-support";
import { mapLinksFixture, saveLink } from "./map-links-support";
import { draft } from "./task-api-support";

let world: Awaited<ReturnType<typeof mapLinksFixture>> | undefined;
afterEach(async () => { await world?.close(); world = undefined; });

describe("map link reads with PostgreSQL", () => {
  it("returns no issue links for an item without published or imported issues", async () => {
    world = await mapLinksFixture();
    await world.service.add({ projectId: world.project.id, taskId: world.taskId, actorUserId: world.ownerId, target: { kind: "entity", itemId: world.entities[0]!.id, operation: "investigate", intent: "Conferir" } });
    const result = await world.service.byItem({ projectId: world.project.id, kind: "entity", itemId: world.entities[1]!.id, limit: 20 });
    expect(result).toEqual({ items: [], nextCursor: null });
  });

  it("shows entity, connection, and removed targets with their level and map state", async () => {
    world = await mapLinksFixture();
    const [connection] = await world.database.insert(mapConnections).values({ mapId: world.mapId, sourceId: world.entities[0]!.id, targetId: world.entities[1]!.id, type: "reads" }).returning();
    await world.database.insert(taskMapLinks).values([{ taskId: world.taskId, mapId: world.mapId, entityId: world.entities[0]!.id, operation: "change", intent: "API", baseRevision: 6, createdAt: new Date("2026-01-01"), createdByUserId: world.ownerId, updatedByUserId: world.ownerId }, { taskId: world.taskId, mapId: world.mapId, connectionId: connection!.id, operation: "investigate", intent: "Fluxo", baseRevision: 6, createdAt: new Date("2026-01-02"), createdByUserId: world.ownerId, updatedByUserId: world.ownerId }, { taskId: world.taskId, mapId: world.mapId, entityId: world.entities[1]!.id, operation: "remove", intent: "Banco", baseRevision: 6, createdAt: new Date("2026-01-03"), createdByUserId: world.ownerId, updatedByUserId: world.ownerId }]);
    await world.database.update(mapEntities).set({ removedAt: new Date() }).where(eq(mapEntities.id, world.entities[1]!.id));
    const result = await world.service.byTask({ projectId: world.project.id, taskId: world.taskId });
    expect(result.mapHasItems).toBe(true);
    const author = { createdByName: expect.any(String), updatedByName: expect.any(String) };
    expect(result.items).toMatchObject([{ kind: "entity", state: "active", itemState: "planned", levelId: null, ...author }, { kind: "connection", name: "API → Banco", itemState: null, levelId: null, ...author }, { kind: "entity", state: "Removed", itemState: null, levelId: null, ...author }]);
  });

  it("keeps creation order and breaks equal timestamps by ID after editing", async () => {
    world = await mapLinksFixture();
    const first = await saveLink(world);
    const second = await saveLink(world, world.entities[1]!.id);
    const scope = { projectId: world.project.id, taskId: world.taskId };
    const expected = [first.id, second.id].sort();
    expect((await world.service.byTask(scope)).items.map((item) => item.id)).toEqual(expected);
    await world.service.update({ ...scope, actorUserId: world.ownerId, linkId: first.id, expectedVersion: 1, target: { kind: "entity", itemId: first.entityId!, operation: "remove", intent: "Remover" } });
    expect((await world.service.byTask(scope)).items.map((item) => item.id)).toEqual(expected);
  });

  it("V-09b returns the 20 newest issues first and the oldest of 21 on the next page", async () => {
    world = await mapLinksFixture();
    const base = Date.parse("2026-12-01T12:00:00.000Z");
    for (let number = 1; number <= 21; number += 1) await seedImportedLink(world, { number, createdAt: new Date(base + number * 1000) });
    const query = { projectId: world.project.id, kind: "entity" as const, itemId: world.entities[0]!.id, limit: 20 };
    const first = await world.service.byItem(query);
    const second = await world.service.byItem({ ...query, cursor: first.nextCursor! });
    expect(first.items.map((item) => item.issueNumber)).toEqual(Array.from({ length: 20 }, (_, index) => 21 - index));
    expect(second).toMatchObject({ items: [{ issueNumber: 1 }], nextCursor: null });
    expect(first.items[0]).toMatchObject({ operatorName: null, progress: { stage: "planning", stageState: "pending" } });
  });

  it("V-09b returns no cursor for exactly 20 issues and does not repeat or skip equal timestamps", async () => {
    world = await mapLinksFixture();
    const createdAt = new Date("2026-12-01T12:00:00.000Z");
    for (let number = 1; number <= 20; number += 1) await seedImportedLink(world, { number, createdAt });
    const query = { projectId: world.project.id, kind: "entity" as const, itemId: world.entities[0]!.id, limit: 20 };
    expect((await world.service.byItem(query)).nextCursor).toBeNull();
    await seedImportedLink(world, { number: 21, createdAt });
    const first = await world.service.byItem(query);
    const second = await world.service.byItem({ ...query, cursor: first.nextCursor! });
    expect(new Set([...first.items, ...second.items].map((item) => item.issueNumber)).size).toBe(21);
    expect(second.items).toHaveLength(1);
  });

  it("V-09c leaves out a draft with the target and an issue linked only to an inner item", async () => {
    world = await mapLinksFixture({ taskStatus: "draft_ready" });
    const parent = world.entities[0]!.id;
    await world.database.insert(taskDraftRevisions).values({ taskId: world.taskId, revisionNumber: 8, parentRevisionId: world.revisionId, createdByUserId: world.ownerId, canonicalDraft: { ...draft, mapTargets: [{ kind: "entity", itemId: parent, operation: "change", intent: "Rascunho", baseRevision: 6, name: "API", type: "backend" }] } });
    const [child] = await world.database.insert(mapEntities).values({ mapId: world.mapId, type: "worker", name: "Interno", parentId: parent }).returning();
    await seedImportedLink(world, { number: 1, entityId: child!.id });
    const query = { projectId: world.project.id, kind: "entity" as const, limit: 20 };
    expect(await world.service.byItem({ ...query, itemId: parent })).toEqual({ items: [], nextCursor: null });
    expect((await world.service.byItem({ ...query, itemId: child!.id })).items).toMatchObject([{ issueNumber: 1 }]);
  });
});
