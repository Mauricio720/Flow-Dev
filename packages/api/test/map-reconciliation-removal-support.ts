import { eq } from "drizzle-orm";
import { mapEntities, taskMapLinks } from "../src/infra/database/schema";
import { mapCycleWorld, type Answer } from "./map-cycle-support";

export const remove = (outcome: "removed" | "changed"): Answer => (alias) => ({ outcome, operations: [{ op: "remove", target: alias }] });
type World = Awaited<ReturnType<typeof mapCycleWorld>>;
type Options = { banco?: Answer; prepare?: (world: World) => Promise<void> };

export async function removalWorld(outcome: "removed" | "changed", options: Options = {}) {
  const world = await mapCycleWorld();
  await renameWorkerToCache(world);
  await options.prepare?.(world);
  await world.tick();
  await world.answer({ API: "Go", Banco: options.banco ?? "Postgres", Cache: remove(outcome) });
  await world.decide("API", "accepted");
  return world;
}

async function renameWorkerToCache(world: World) {
  const link = world.linkOf("Worker");
  const index = world.links.findIndex((item) => item.id === link.id);
  const worker = await world.entity("Worker");
  await world.setup.database.update(mapEntities).set({ name: "Cache" }).where(eq(mapEntities.id, worker.id));
  await world.setup.database.update(taskMapLinks).set({ intent: "Ajustar Cache" }).where(eq(taskMapLinks.id, link.id));
  world.links[index] = { ...world.links[index]!, intent: "Ajustar Cache" };
}
