import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { mapEntities, mapEntityGuides, projectMaps, taskMapContextDeliveries, taskMapContexts, taskMapLinks, taskOperations } from "../src/infra/database/schema";
import { createMapContextService } from "../src/application/services/map-context/mapContextService";
import { DrizzleMapContextDao } from "../src/infra/database/dao/map-context/drizzleMapContextDao";
import { closeTaskFixture } from "./task-api-support";
import { FakePlanningGateway, plannerFor } from "./planning-provider-fixture";
import { publishedTask, startPlanning } from "./planning-support";

afterEach(async () => { await closeTaskFixture(); });

describe("planning map context", () => {
  it("V-03a and V-03b shares the same version and records the delivery against the plan operation", async () => {
    const setup = await publishedTask();
    const map = await linkMap(setup);
    await setup.database.insert(mapEntityGuides).values({ mapId: map.id, entityId: map.entityId, kind: "spec", name: "Checkout", path: "docs/checkout/spec.md", otherPaths: [], createdByUserId: setup.ownerId });
    const service = createMapContextService(new DrizzleMapContextDao(setup.database));
    const sessionVersion = await service.forTask({ taskId: setup.taskId, projectId: setup.project.id });
    const operation = await startPlanning(setup);
    const [storedOperation] = await setup.database.select().from(taskOperations).where(eq(taskOperations.id, operation.operationId));
    const gateway = new FakePlanningGateway();
    await plannerFor(setup, gateway).worker.tick();
    expect(gateway.calls[0]?.mapContext).toContain("docs/checkout/spec.md");
    expect(gateway.calls[0]?.mapContext).toContain("não conferidas nesta pasta");
    expect(gateway.calls[0]?.inputHash).toBe(storedOperation!.inputHash);
    const [delivery] = await setup.database.select().from(taskMapContextDeliveries).where(eq(taskMapContextDeliveries.operationId, operation.operationId));
    expect(delivery).toMatchObject({ contextId: sessionVersion!.contextId, operationId: operation.operationId, missingGuides: [] });
    expect(await setup.database.select().from(taskMapContexts)).toHaveLength(1);
  });

  it("V-03c leaves the prompt input hash unchanged and attaches no context when there is no map link", async () => {
    const setup = await publishedTask();
    const operation = await startPlanning(setup);
    const [storedOperation] = await setup.database.select().from(taskOperations).where(eq(taskOperations.id, operation.operationId));
    const gateway = new FakePlanningGateway();
    await plannerFor(setup, gateway).worker.tick();
    expect(gateway.calls[0]?.mapContext).toBeNull();
    expect(gateway.calls[0]?.inputHash).toBe(storedOperation!.inputHash);
    expect(await setup.database.select().from(taskMapContexts)).toEqual([]);
    expect(await setup.database.select().from(taskMapContextDeliveries)).toEqual([]);
  });
});

async function linkMap(setup: Awaited<ReturnType<typeof publishedTask>>) {
  const [map] = await setup.database.insert(projectMaps).values({ projectId: setup.project.id, revisionNumber: 0 }).returning();
  const [entity] = await setup.database.insert(mapEntities).values({ mapId: map!.id, type: "backend", name: "API", state: "identified", codeRefs: [] }).returning();
  await setup.database.insert(taskMapLinks).values({ taskId: setup.taskId, mapId: map!.id, entityId: entity!.id, operation: "change", intent: "Ajustar API", baseRevision: 0, createdByUserId: setup.ownerId, updatedByUserId: setup.ownerId });
  return { id: map!.id, entityId: entity!.id };
}
