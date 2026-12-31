import { expect, it } from "vitest";
import { mapChatRequests, projectMaps } from "../src/infra/database/schema";
import { mapCaseWorld, NOW, type CaseWorld } from "./application-map-case-support";
import { realCaller } from "./application-map-router-support";

const HOST = "notebook-ana:ana";
const MORE_THAN_TWO_MINUTES = 120_001;

async function queuedFor(age: number) {
  const world = await mapCaseWorld();
  const [map] = await world.state.database.insert(projectMaps).values({ projectId: world.project.id }).returning();
  const request = { mapId: map!.id, context: { levelId: null, selected: null } };
  await world.state.database.insert(mapChatRequests).values({ ...request, userId: world.ana.userId, requestKey: "fila", hostId: HOST, createdAt: new Date(NOW.getTime() - age) });
  const other = (hostId: string, leaseUntil: Date) => world.state.database.insert(mapChatRequests).values({ ...request, userId: world.admin.userId, requestKey: "outro", hostId, state: "running", leaseUntil });
  return { world, other };
}

const activeOf = async (world: CaseWorld) => (await realCaller(world, world.ana.userId).chat({ projectId: world.project.id })).active;

it.each([
  ["1 min 59 s", 119_000, null],
  ["exactly 2 min", 120_000, null],
  ["more than 2 min", MORE_THAN_TWO_MINUTES, "notebook-ana"],
])("V-06j names the stalled machine of a request queued for %s", async (_age, age, stalledMachine) => {
  const { world } = await queuedFor(age);
  expect(await activeOf(world)).toMatchObject({ state: "queued", stalledMachine });
});

it.each([
  { machine: "busy with another request", hostId: HOST, leaseLeft: 30_000, stalledMachine: null },
  { machine: "holding an expired lease", hostId: HOST, leaseLeft: -1, stalledMachine: "notebook-ana" },
  { machine: "idle while another machine works", hostId: "notebook-bruno:bruno", leaseLeft: 30_000, stalledMachine: "notebook-ana" },
])("V-06j answers for a machine $machine", async ({ hostId, leaseLeft, stalledMachine }) => {
  const { world, other } = await queuedFor(MORE_THAN_TWO_MINUTES);
  await other(hostId, new Date(NOW.getTime() + leaseLeft));
  expect(await activeOf(world)).toMatchObject({ state: "queued", stalledMachine });
});
