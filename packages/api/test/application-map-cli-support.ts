import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach } from "vitest";
import type { LocalAgentRunner } from "../src/application/agents/localAgentRunner";
import { ProviderRunner } from "../src/infra/agents/providerRunner";
import { mapChatRequests, mapEntities, projectAgentSettings, projectMaps } from "../src/infra/database/schema";
import { createMapChatWorker } from "../src/infra/mapChatWorkerComposition";
import { applicationMapWorld } from "./application-map-support";
import { FAKE_CLI } from "./fixtures/agents/fakeCliPath";

export const PROVIDERS = ["claude", "codex"] as const;
export type Provider = (typeof PROVIDERS)[number];
export const PROVIDER_CHOICE = { claude: { provider: "claude", model: "sonnet", effort: "low" }, codex: { provider: "codex", model: "gpt-6.1-sol", effort: "high" } } as const;
export const ANSWER = { mode: "answer", value: { kind: "answer", message: "Nada a mudar.", operations: [] } };
export type CliWorld = Awaited<ReturnType<typeof applicationMapWorld>>;

const homes: string[] = [];
afterEach(async () => { await Promise.all(homes.splice(0).map((home) => rm(home, { recursive: true, force: true }))); });

export async function fakeCliHome(signedIn = true) {
  const home = await mkdtemp(join(tmpdir(), "map-agent-"));
  homes.push(home);
  if (!signedIn) return home;
  await mkdir(join(home, ".codex"));
  await writeFile(join(home, ".codex", "auth.json"), "{}");
  return home;
}

export const scenario = (home: string, value: { claude?: unknown; codex?: unknown }) => writeFile(join(home, "fake-scenario.json"), JSON.stringify(value));
export const recorded = (file: string) => readFile(file, "utf8").then((text) => JSON.parse(text) as { args: string[]; env: Record<string, string>; cwd: string; stdin: string });

export function cliRunner(home: string, bin = FAKE_CLI) {
  return new ProviderRunner({ claudeBin: bin, codexBin: bin, env: { PATH: process.env.PATH, HOME: home, DATABASE_URL: "postgres://segredo" }, log: () => {} });
}

export const mapWorker = (world: CliWorld, runner: LocalAgentRunner) => createMapChatWorker({ database: world.state.database, runner, hostId: "host-ana" });

export async function sendRequest(world: CliWorld, key: string) {
  return (await world.service.send(world.ana, { projectId: world.project.id, requestKey: key, message: "Mude o mapa", levelId: null, selected: null })).requestId;
}

export async function useChoice(world: CliWorld, choice: { provider: string; model: string; effort: string }) {
  await world.state.database.insert(projectAgentSettings).values({ projectId: world.project.id, agent: "system_design", ...choice });
}

export async function seedEntity(world: CliWorld) {
  const [map] = await world.state.database.insert(projectMaps).values({ projectId: world.project.id }).returning();
  await world.state.database.insert(mapEntities).values({ mapId: map!.id, type: "backend", name: "Intocada" });
  return mapContent(world);
}

export async function mapContent(world: CliWorld) {
  const { database } = world.state;
  return { maps: await database.select().from(projectMaps), entities: await database.select().from(mapEntities) };
}

export const requestRows = (world: CliWorld) => world.state.database.select().from(mapChatRequests).orderBy(mapChatRequests.startedAt);
