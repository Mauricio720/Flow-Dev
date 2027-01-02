import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { projectMaps, taskMapLinks } from "../src/infra/database/schema";
import { mapContextFixture, mapConnections, mapEntities, mapRevisions } from "./map-context-support";

describe("map context volume", () => {
  let world: Awaited<ReturnType<typeof mapContextFixture>> | undefined;
  afterEach(async () => { await world?.close(); world = undefined; });

  it("V-13h assembles 20 targets from 300 entities, 600 connections and 1,000 revisions under 500 ms", async () => {
    world = await mapContextFixture();
    const extraEntities = Array.from({ length: 298 }, (_, index) => ({ mapId: world!.mapId, type: "backend", name: `Entity ${index + 2}` }));
    const insertedEntities = await world.database.insert(mapEntities).values(extraEntities).returning();
    const entities = [...world.entities, ...insertedEntities];
    const connections = Array.from({ length: 600 }, (_, index) => ({ mapId: world!.mapId, sourceId: entities[index % 299]!.id, targetId: entities[(index + 1) % 299]!.id, type: "calls", direction: "forward" }));
    await world.database.insert(mapConnections).values(connections);
    await world.database.insert(mapRevisions).values(Array.from({ length: 1000 }, (_, index) => ({ mapId: world!.mapId, number: index + 7, itemKind: "entity", itemId: entities[index % 300]!.id, action: "updated", before: { id: entities[index % 300]!.id, parentId: null, type: "backend", name: `Old ${index}`, technology: "TypeScript", responsibility: "Service", state: "identified", codeRefs: [], version: 1, removedAt: null }, after: { id: entities[index % 300]!.id, parentId: null, type: "backend", name: `Entity ${index}`, technology: "TypeScript", responsibility: "Service", state: "identified", codeRefs: [], version: 2, removedAt: null } })));
    await world.database.update(projectMaps).set({ revisionNumber: 1006 }).where(eq(projectMaps.id, world.mapId));
    await world.database.insert(taskMapLinks).values(entities.slice(1, 20).map((entity, index) => ({ taskId: world!.taskId, mapId: world!.mapId, entityId: entity.id, operation: "change", intent: `Change ${index}`, baseRevision: 6, createdByUserId: world!.ownerId, updatedByUserId: world!.ownerId })));
    const started = performance.now();
    const context = await world.service.forTask({ taskId: world.taskId, projectId: world.project.id });
    const elapsed = performance.now() - started;
    expect(context?.targets).toBe(20);
    expect(elapsed).toBeLessThan(500);
  });
});

