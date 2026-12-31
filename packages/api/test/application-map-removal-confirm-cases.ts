import { eq } from "drizzle-orm";
import { expect, it } from "vitest";
import { MapChangeService } from "../src/application/services/application-map/mapChangeService";
import { mapChatRequests, mapConnections, mapEntities, mapRevisions } from "../src/infra/database/schema";
import { DrizzleMapDao } from "../src/infra/database/dao/application-map/drizzleMapDao";
import { applyOperations, claimRequest, mapCaseWorld, referenceTo, repositoryAccess, NOW, type CaseWorld } from "./application-map-case-support";
import { seedBackend } from "./application-map-removal-cases";

async function pendingRemoval(world: CaseWorld) {
  const { reference } = await seedBackend(world);
  const claim = await claimRequest(world, world.ana);
  await applyOperations(world, { claim, references: [reference], operations: [{ op: "remove", target: "e1" }] });
  const [request] = await world.state.database.select().from(mapChatRequests);
  const { listHash } = request!.removal as { listHash: string };
  const service = new MapChangeService(new DrizzleMapDao(world.state.database), repositoryAccess(world.state), () => NOW);
  return { service, input: { projectId: world.project.id, requestId: claim.requestId, listHash } };
}

const revisionCount = async (world: CaseWorld) => (await world.state.database.select().from(mapRevisions)).length;

it("V-04h removes a single connection at once, with one revision and no pending removal", async () => {
  const world = await mapCaseWorld();
  await seedBackend(world);
  const [edge] = await world.state.database.select().from(mapConnections).where(eq(mapConnections.type, "writes"));
  const claim = await claimRequest(world, world.ana);
  await applyOperations(world, { claim, references: [referenceTo("c1", "connection", edge!)], operations: [{ op: "remove", target: "c1" }] });
  const connections = await world.state.database.select().from(mapConnections);
  expect(connections.filter((item) => item.removedAt !== null).map((item) => item.id)).toEqual([edge!.id]);
  expect((await world.state.database.select().from(mapEntities)).filter((item) => item.removedAt !== null)).toEqual([]);
  expect(await world.state.database.select().from(mapRevisions)).toMatchObject([{ itemId: edge!.id, itemKind: "connection", action: "removed" }]);
  expect((await world.state.database.select().from(mapChatRequests))[0]).toMatchObject({ removal: null, removalState: null, result: { applied: [{ label: "API → Banco" }], refused: [] } });
});

it("V-04i refuses the second confirmation without new revisions", async () => {
  const world = await mapCaseWorld();
  const { service, input } = await pendingRemoval(world);
  await expect(service.confirmRemoval(world.ana, input)).resolves.toMatchObject({ changed: false });
  await expect(service.confirmRemoval(world.ana, input)).rejects.toMatchObject({ reason: "removal_resolved" });
  expect(await revisionCount(world)).toBe(6);
});

it("V-04i lets only one of two simultaneous confirmations remove the items", async () => {
  const world = await mapCaseWorld();
  const { service, input } = await pendingRemoval(world);
  const outcomes = await Promise.allSettled([service.confirmRemoval(world.ana, input), service.confirmRemoval(world.ana, input)]);
  expect(outcomes.map((item) => item.status).sort()).toEqual(["fulfilled", "rejected"]);
  expect(outcomes.find((item) => item.status === "rejected")).toMatchObject({ reason: { reason: "removal_resolved" } });
  expect(await revisionCount(world)).toBe(6);
});

it("V-04i refuses another person confirming the removal, which stays pending", async () => {
  const world = await mapCaseWorld();
  const { service, input } = await pendingRemoval(world);
  await expect(service.confirmRemoval(world.admin, input)).rejects.toMatchObject({ reason: "request_not_found" });
  expect(await revisionCount(world)).toBe(0);
  expect((await world.state.database.select().from(mapChatRequests))[0]?.removalState).toBe("pending");
  expect((await world.state.database.select().from(mapEntities)).filter((item) => item.removedAt !== null)).toEqual([]);
});
