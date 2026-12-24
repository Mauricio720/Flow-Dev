import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ComprehensionIllustrationWorker } from "../src/controllers/comprehensionIllustrationWorker";
import { ComprehensionTextWorker, type TextWorkerDeps } from "../src/controllers/comprehensionTextWorker";
import { CodexIllustrationRunner } from "../src/infra/agents/codexIllustrationRunner";
import { CodexComprehensionImageGateway } from "../src/infra/comprehension/codexComprehensionImageGateway";
import { DrizzleComprehensionDao } from "../src/infra/database/dao/comprehension/drizzleComprehensionDao";
import { createAgentSettingsService } from "../src/infra/agentComposition";
import { ProviderRunner } from "../src/infra/agents/providerRunner";
import { LocalComprehensionTextGateway } from "../src/infra/comprehension/localComprehensionTextGateway";
import { createComprehensionRegistry } from "../src/infra/comprehensionComposition";
import { DrizzleComprehensionWorkerDao } from "../src/infra/database/dao/comprehension/drizzleComprehensionWorkerDao";
import { comprehensionWorld, experienceContent, HOST_ID, linkFolder, type ComprehensionWorld } from "./comprehension-service-support";
import { FAKE_CLI } from "./fixtures/agents/fakeCliPath";

const homes: string[] = [];

export async function cleanAgentHomes() {
  await Promise.all(homes.splice(0).map((home) => rm(home, { recursive: true, force: true })));
}

export const answer = (value: unknown = experienceContent()) => ({ mode: "answer", value });

export async function agentHome(scenario: { claude?: unknown; codex?: unknown }, signedIn = true) {
  const home = await mkdtemp(join(tmpdir(), "comprehension-agent-"));
  homes.push(home);
  if (signedIn) {
    await mkdir(join(home, ".codex"));
    await writeFile(join(home, ".codex", "auth.json"), "{}");
  }
  await script(home, scenario);
  return home;
}

export function script(home: string, scenario: { claude?: unknown; codex?: unknown }) {
  return writeFile(join(home, "fake-scenario.json"), JSON.stringify(scenario));
}

export const agentEnv = (home: string) => ({ PATH: process.env.PATH, HOME: home });

export function providerRunner(home: string) {
  return new ProviderRunner({ claudeBin: FAKE_CLI, codexBin: FAKE_CLI, env: agentEnv(home), log: () => {} });
}

type TextWorkerOptions = Partial<Pick<TextWorkerDeps, "log" | "heartbeatMs" | "hostId" | "registry">> & { now?: () => Date; timeoutMs?: number };

export function textWorker(world: ComprehensionWorld, home: string, options: TextWorkerOptions = {}) {
  const { now, timeoutMs, ...deps } = options;
  const gateway = new LocalComprehensionTextGateway(providerRunner(home), timeoutMs);
  return new ComprehensionTextWorker({ claims: new DrizzleComprehensionWorkerDao(world.database, now), registry: createComprehensionRegistry(world.database, HOST_ID), agents: createAgentSettingsService(world.database), gateway, hostId: HOST_ID, log: () => {}, ...deps });
}

export async function requestedWorld(scenario: { claude?: unknown; codex?: unknown } = { claude: answer() }) {
  const world = await comprehensionWorld();
  const folder = await linkFolder(world, world.ana.userId);
  const home = await agentHome(scenario);
  const request = await world.service.generate(world.ana, world.input);
  return { world, folder, home, request };
}

export const PNG_BASE64 = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 7]).toString("base64");

export const drawing = (altText = "Ilustração gerada", extra: Record<string, unknown> = {}) => ({ mode: "image", value: { altText, png: PNG_BASE64 }, ...extra });

export function illustrationWorker(world: ComprehensionWorld, home: string, options: { heartbeatMs?: number } = {}) {
  const gateway = new CodexComprehensionImageGateway(new CodexIllustrationRunner({ bin: FAKE_CLI, env: agentEnv(home) }));
  return new ComprehensionIllustrationWorker({ claims: new DrizzleComprehensionWorkerDao(world.database), experiences: new DrizzleComprehensionDao(world.database), gateway, hostId: HOST_ID, log: () => {}, ...options });
}
