import { afterEach, describe, expect, it } from "vitest";
import { mapEntities, taskMapLinks } from "../src/infra/database/schema";
import { closeMapCycle, mapCycleWorld } from "./map-cycle-support";

afterEach(closeMapCycle);

async function concludedWithNewLink() {
  const world = await mapCycleWorld();
  await world.tick();
  await world.answer({ API: "Go", Banco: "Postgres", Worker: "Node" });
  for (const name of ["API", "Banco", "Worker"]) await world.decide(name, "accepted");
  await world.conclude();
  const [entity] = await world.setup.database.insert(mapEntities).values({ mapId: (await world.entity("API")).mapId, type: "queue", name: "Fila" }).returning();
  const [link] = await world.setup.database.insert(taskMapLinks).values({ taskId: world.setup.taskId, mapId: entity!.mapId, entityId: entity!.id, operation: "change", intent: "Ajustar Fila", baseRevision: 3, createdByUserId: world.setup.ownerId, updatedByUserId: world.setup.ownerId }).returning();
  world.links.push(link!);
  return { world, link: link! };
}

describe("map reconciliation reopened by a new link", () => {
  it("V-07k blocks publication and proposes only the new target", async () => {
    const { world, link } = await concludedWithNewLink();
    expect(await world.situation()).toMatchObject({ state: "preparing" });
    await expect(world.conclude()).rejects.toMatchObject({ code: "map_reconciliation_incomplete" });
    await world.tick();
    const record = await world.latest();
    expect(record.reconciliation).toMatchObject({ state: "open", revisionTo: null });
    expect(record.run).toMatchObject({ state: "generating", linkIds: [link.id] });
  });

  it("V-07k writes only the change of the new target in the second conclusion", async () => {
    const { world } = await concludedWithNewLink();
    await world.tick();
    await world.answer({ Fila: "SQS" });
    expect(await world.situation()).toEqual({ state: "pending", pendingTargets: 1 });
    await world.decide("Fila", "accepted");
    const [revision, api] = [await world.revision(), await world.entity("API")];
    await expect(world.conclude()).resolves.toMatchObject({ revisionFrom: revision, revisionTo: revision + 1, applied: 1, alreadyConcluded: false });
    expect((await world.entity("Fila")).technology).toBe("SQS");
    expect((await world.entity("API")).version).toBe(api.version);
    await expect(world.conclude()).resolves.toMatchObject({ applied: 1, alreadyConcluded: true });
  });

  it("V-07k keeps the decisions already written to the map out of reach", async () => {
    const { world } = await concludedWithNewLink();
    await world.tick();
    await world.answer({ Fila: "SQS" });
    await expect(world.decide("API", "rejected", "Mudei de ideia")).rejects.toMatchObject({ code: "map_decision_conflict", message: "Esta decisão já foi gravada no mapa." });
    await expect(world.adjust("API", "Outra tecnologia")).rejects.toMatchObject({ code: "map_decision_conflict" });
    expect(await world.proposal("API")).toMatchObject({ decision: "accepted" });
  });

  it("V-07k shows the failure of the new target and lets the operator decide it", async () => {
    const { world } = await concludedWithNewLink();
    await world.tick();
    const run = (await world.latest()).run!;
    await world.dao.finishRun({ id: run.id, state: "failed", reason: "Limite de uso", revision: run.revision });
    expect(await world.situation()).toMatchObject({ state: "failed", reason: "Limite de uso", pendingTargets: 1 });
    await world.decide("Fila", "unchanged", "Conferido à mão");
    await expect(world.conclude()).resolves.toMatchObject({ applied: 0, decisions: { accepted: 3, unchanged: 1 } });
  });
});
