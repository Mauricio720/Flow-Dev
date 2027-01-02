import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { projectMaps, taskMapLinks } from "../src/infra/database/schema";
import { mapConnections, mapContextFixture, mapEntities, mapRevisions } from "./map-context-support";

type World = Awaited<ReturnType<typeof mapContextFixture>>;
type Change = { number: number; action: "created" | "removed" | "restored" };

const REVISION_STEP = 100;
let sequence = 0;
const endOf = (revision: number) => revision * REVISION_STEP + REVISION_STEP - 1;
const nextNumber = (revision: number) => revision * REVISION_STEP + (sequence++ % (REVISION_STEP - 1));

describe("map context connections at the link revision", () => {
  let world: World | undefined;
  afterEach(async () => { await world?.close(); world = undefined; });

  it("REQ-003 lists only connections that existed and were not removed at the link revision", async () => {
    world = await contextAtRevision(8);
    const api = world.entities[0]!;
    const cases: [string, Change[]][] = [["criada-na-10", [{ number: 10, action: "created" }]], ["criada-na-9", [{ number: 9, action: "created" }]], ["criada-na-8", [{ number: 8, action: "created" }]], ["removida-na-5", [{ number: 5, action: "removed" }]], ["removida-na-8", [{ number: 8, action: "removed" }]], ["removida-na-9", [{ number: 9, action: "removed" }]], ["removida-na-4-volta-na-11", [{ number: 4, action: "removed" }, { number: 11, action: "restored" }]], ["removida-na-3-volta-na-7", [{ number: 3, action: "removed" }, { number: 7, action: "restored" }]], ["sem-historico", []]];
    for (const [protocol, changes] of cases) {
      await addConnection(world, { sourceId: api.id, targetId: world.entities[1]!.id, protocol, changes });
    }
    const context = await world.service.forTask({ taskId: world.taskId, projectId: world.project.id });
    const protocols = context!.input.targets[0]!.connections.filter((item) => item.relativeDirection === "outgoing").map((item) => item.connection.protocol).sort();
    expect(protocols).toEqual(["criada-na-8", "removida-na-3-volta-na-7", "removida-na-9", "sem-historico"]);
  });

  it("REQ-003 applies the same rule to incoming connections and keeps the target of B-01", async () => {
    world = await contextAtRevision(8);
    const [api, other] = world.entities;
    await addConnection(world, { sourceId: other!.id, targetId: api!.id, protocol: "depois", changes: [{ number: 10, action: "created" }] });
    await addConnection(world, { sourceId: other!.id, targetId: api!.id, protocol: "antes", changes: [{ number: 2, action: "created" }] });
    const existing = await world.service.forTask({ taskId: world.taskId, projectId: world.project.id });
    expect(existing!.input.targets[0]!.connections.map((item) => item.connection.protocol)).toEqual(["antes"]);
    await world.database.insert(mapRevisions).values({ mapId: world.mapId, number: nextNumber(11), itemKind: "entity", itemId: api!.id, action: "created", before: null, after: entityState(api!) });
    const later = await world.service.forTask({ taskId: world.taskId, projectId: world.project.id });
    expect(later!.input.targets[0]).toMatchObject({ item: { id: api!.id }, changed: true });
    expect(later!.input.targets[0]!.connections.map((item) => item.connection.protocol)).toEqual(["antes"]);
  });

  it("REQ-003 keeps a shared connection visible once when the two targets were linked at different revisions", async () => {
    world = await contextAtRevision(6);
    const [api, other] = world.entities;
    await linkAt(world, { entityId: other!.id, revision: 9 });
    await addConnection(world, { sourceId: api!.id, targetId: other!.id, protocol: "nova", changes: [{ number: 8, action: "created" }] });
    await addConnection(world, { sourceId: api!.id, targetId: other!.id, protocol: "antiga", changes: [{ number: 2, action: "created" }] });
    const context = await world.service.forTask({ taskId: world.taskId, projectId: world.project.id });
    const seen = context!.input.targets.map((item) => item.connections.map((connection) => connection.connection.protocol));
    expect(seen).toEqual([["antiga"], ["nova"]]);
  });

  it("REQ-003 keeps a connection target and its ends even when they are newer than the link", async () => {
    world = await contextAtRevision(8);
    const [api, other] = world.entities;
    const edge = await addConnection(world, { sourceId: api!.id, targetId: other!.id, protocol: "alvo", changes: [{ number: 10, action: "created" }] });
    await world.database.update(taskMapLinks).set({ entityId: null, connectionId: edge.id }).where(eq(taskMapLinks.id, world.link.id));
    const context = await world.service.forTask({ taskId: world.taskId, projectId: world.project.id });
    expect(context!.input.targets[0]).toMatchObject({ item: { protocol: "alvo" }, changed: true, connections: [{ source: { id: api!.id }, target: { id: other!.id } }] });
  });
});

async function contextAtRevision(revision: number) {
  const world = await mapContextFixture();
  await world.database.update(projectMaps).set({ revisionNumber: endOf(100) }).where(eq(projectMaps.id, world.mapId));
  await world.database.update(taskMapLinks).set({ baseRevision: endOf(revision) }).where(eq(taskMapLinks.id, world.link.id));
  return world;
}

async function linkAt(world: World, input: { entityId: string; revision: number }) {
  await world.database.insert(taskMapLinks).values({ taskId: world.taskId, mapId: world.mapId, entityId: input.entityId, operation: "change", intent: "Alterar", baseRevision: endOf(input.revision), createdByUserId: world.ownerId, updatedByUserId: world.ownerId, createdAt: new Date("2027-06-01T00:00:00Z") });
}

function entityState(row: typeof mapEntities.$inferSelect) {
  return { id: row.id, parentId: row.parentId, type: row.type, name: row.name, technology: row.technology, responsibility: row.responsibility, state: row.state, codeRefs: row.codeRefs, version: row.version, removedAt: null };
}

async function addConnection(world: World, input: { sourceId: string; targetId: string; protocol: string; changes: Change[] }) {
  const removedAt = input.changes.at(-1)?.action === "removed" ? new Date("2026-12-31T00:00:00Z") : null;
  const [row] = await world.database.insert(mapConnections).values({ mapId: world.mapId, sourceId: input.sourceId, targetId: input.targetId, type: "calls", direction: "forward", protocol: input.protocol, removedAt }).returning();
  const active = { id: row!.id, sourceId: row!.sourceId, targetId: row!.targetId, type: row!.type, direction: row!.direction, protocol: row!.protocol, evidence: null, version: 1, removedAt: null };
  const removed = { ...active, removedAt: "2026-12-31T00:00:00.000Z" };
  const states = { created: { before: null, after: active }, removed: { before: active, after: removed }, restored: { before: removed, after: active } };
  for (const change of input.changes) await world.database.insert(mapRevisions).values({ mapId: world.mapId, number: nextNumber(change.number), itemKind: "connection", itemId: row!.id, action: change.action, ...states[change.action] });
  return row!;
}
