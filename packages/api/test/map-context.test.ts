import { afterEach, describe, expect, it } from "vitest";
import { taskMapContextDeliveries, taskMapContexts, taskOperations } from "../src/infra/database/schema";
import { addSpec, mapContextFixture } from "./map-context-support";

describe("map context versions", () => {
  let world: Awaited<ReturnType<typeof mapContextFixture>> | undefined;
  afterEach(async () => { await world?.close(); world = undefined; });

  it("V-04a reuses an unchanged version and records each delivery", async () => {
    world = await mapContextFixture();
    await addOperation(world, "00000000-0000-4000-8000-000000000072");
    const first = await world.service.forTask({ taskId: world.taskId, projectId: world.project.id });
    const second = await world.service.forTask({ taskId: world.taskId, projectId: world.project.id });
    expect(first).toMatchObject({ number: 1, targets: 1 });
    expect(second?.contextId).toBe(first?.contextId);
    await world.service.recordDelivery({ contextId: first!.contextId, operationId: "00000000-0000-4000-8000-000000000071", missingGuides: [] });
    await world.service.recordDelivery({ contextId: first!.contextId, operationId: "00000000-0000-4000-8000-000000000072", missingGuides: [] });
    expect(await world.database.select().from(taskMapContexts)).toHaveLength(1);
    expect(await world.database.select().from(taskMapContextDeliveries)).toHaveLength(2);
  });

  it("V-04b creates a new immutable version when a guide is linked", async () => {
    world = await mapContextFixture();

    const first = await world.service.forTask({ taskId: world.taskId, projectId: world.project.id });
    await world.service.recordDelivery({ contextId: first!.contextId, operationId: "00000000-0000-4000-8000-000000000071", missingGuides: [] });
    await addSpec(world);
    const second = await world.service.forTask({ taskId: world.taskId, projectId: world.project.id });
    expect(second).toMatchObject({ number: 2, input: { targets: [{ guides: [{ path: "docs/spec.md" }] }] } });
    expect(second?.contextId).not.toBe(first?.contextId);
    expect((await world.database.select().from(taskMapContexts)).map((row) => row.content)).toHaveLength(2);
    expect(await world.database.select().from(taskMapContextDeliveries)).toMatchObject([{ contextId: first!.contextId }]);
  });

  it("V-04c coalesces simultaneous mounts into one version", async () => {
    world = await mapContextFixture();
    await addOperation(world, "00000000-0000-4000-8000-000000000072");
    const [first, second] = await Promise.all([world.service.forTask({ taskId: world.taskId, projectId: world.project.id }), world.service.forTask({ taskId: world.taskId, projectId: world.project.id })]);
    expect(first?.contextId).toBe(second?.contextId);
    await Promise.all([world.service.recordDelivery({ contextId: first!.contextId, operationId: "00000000-0000-4000-8000-000000000071", missingGuides: [] }), world.service.recordDelivery({ contextId: second!.contextId, operationId: "00000000-0000-4000-8000-000000000072", missingGuides: [] })]);
    expect(await world.database.select().from(taskMapContexts)).toHaveLength(1);
    expect(await world.database.select().from(taskMapContextDeliveries)).toHaveLength(2);
  });
});

async function addOperation(world: Awaited<ReturnType<typeof mapContextFixture>>, id: string) {
  await world.database.insert(taskOperations).values({ id, taskId: world.taskId, kind: "generate", state: "succeeded", initiatedSessionId: world.ownerId, baseTaskVersion: 9 });
}
