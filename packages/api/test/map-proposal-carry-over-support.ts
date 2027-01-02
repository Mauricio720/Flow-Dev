import { mapCycleWorld, type Answer } from "./map-cycle-support";

export const FIRST: Record<string, Answer> = { API: "Go", Banco: "Postgres", Worker: "Node" };

export async function decidedVersion(options: { concluded: boolean } = { concluded: true }) {
  const world = await mapCycleWorld();
  await world.tick();
  await world.answer(FIRST);
  await world.decide("API", "accepted");
  await world.decide("Banco", "rejected", "Manter como está");
  await world.decide("Worker", "accepted");
  if (options.concluded) await world.conclude();
  world.newCode("tree-b");
  await world.tick();
  return world;
}

export async function attemptedTwice(world: Awaited<ReturnType<typeof mapCycleWorld>>, between: () => Promise<void>) {
  await world.answer({ API: FIRST.API!, Banco: FIRST.Banco! });
  await between();
  await world.service.retry({ ...world.scope, codeTree: world.state.tree, requestKey: crypto.randomUUID(), actorId: world.setup.ownerId, hostId: world.state.host });
  await world.tick();
  await world.answer({ Worker: FIRST.Worker! });
}
