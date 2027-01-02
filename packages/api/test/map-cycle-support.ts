import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import type { Operation } from "../src/application/application-map/mapOperations";
import { mapEntities, taskMachines } from "../src/infra/database/schema";
import { mapReconciliationWorld } from "./map-reconciliation-support";
import { cycleSteps } from "./map-cycle-steps";
import { closeTaskFixture } from "./task-api-support";

export type Aliases = (name: string) => string;
export type Answer = string | null | ((alias: string, aliasOf: Aliases) => { outcome: "created" | "changed" | "removed" | "unchanged"; operations: Operation[] });
export type Published = { startedAt: Date; finishedAt: Date | null } | null;
const folders: string[] = [];

export async function closeMapCycle() {
  await closeTaskFixture();
  await Promise.all(folders.splice(0).map((folder) => rm(folder, { recursive: true, force: true })));
}

export async function mapCycleWorld() {
  const { setup, links } = await mapReconciliationWorld();
  await setup.database.insert(taskMachines).values({ taskId: setup.taskId, hostId: "host" });
  const folder = await mkdtemp(join(tmpdir(), "map-cycle-"));
  folders.push(folder);
  const state = { tree: "tree-a", approvedTree: "tree-a", endedAt: new Date("2026-12-30T00:00:00Z"), host: "host", published: null as Published, notes: [] as string[] };
  const prompts: string[] = [];
  const dataFiles: string[] = [];
  const ended: string[] = [];
  const base = { setup, links: [...links], folder, state, prompts, dataFiles, ended };
  const steps = cycleSteps(base);
  const newCode = (tree: string) => { state.tree = tree; state.approvedTree = tree; state.endedAt = new Date(state.endedAt.getTime() + 1000); };
  const moveTo = async (host: string) => { state.host = host; await setup.database.update(taskMachines).set({ hostId: host }).where(eq(taskMachines.taskId, setup.taskId)); };
  const linkOf = (name: string) => base.links.find((link) => link.intent === `Ajustar ${name}`)!;
  const answer = async (answers: Record<string, Answer>) => writeAnswer({ ...base, linkOf, dao: steps.dao }, answers);
  return { ...base, ...steps, newCode, moveTo, linkOf, answer: async (answers: Record<string, Answer>) => { const path = await answer(answers); await steps.read(); return path; }, write: answer };
}

type Writer = Pick<Awaited<ReturnType<typeof mapReconciliationWorld>>, "setup"> & { folder: string; state: { host: string; notes: string[] }; linkOf: (name: string) => { id: string }; dao: ReturnType<typeof cycleSteps>["dao"] };

async function writeAnswer(world: Writer, answers: Record<string, Answer>) {
  const [run] = await world.dao.listActiveByHost(world.state.host);
  const aliasOfTarget = (name: string) => run!.itemReferences.find((reference) => reference.linkId === world.linkOf(name).id)!.alias;
  const entities = await world.setup.database.select().from(mapEntities);
  const aliasOf: Aliases = (name) => run!.itemReferences.find((reference) => !reference.linkId && reference.id === entities.find((entity) => entity.name === name)!.id)!.alias;
  const targets = Object.entries(answers).map(([name, value]) => reportEntry({ alias: aliasOfTarget(name), value, aliasOf }));
  const directory = join(world.folder, ".flow-spec", "mapa");
  await mkdir(directory, { recursive: true });
  const path = join(directory, `${run!.id}.json`);
  await writeFile(path, JSON.stringify({ targets, notes: world.state.notes }));
  return path;
}

function reportEntry({ alias, value, aliasOf }: { alias: string; value: Answer; aliasOf: Aliases }) {
  const explanation = "Conferido no código";
  if (typeof value === "function") return { target: alias, explanation, ...value(alias, aliasOf) };
  if (value === null) return { target: alias, explanation, outcome: "unchanged", operations: [] };
  return { target: alias, explanation, outcome: "changed", operations: [{ op: "update_entity", target: alias, set: { technology: value }, clear: [] }] };
}
