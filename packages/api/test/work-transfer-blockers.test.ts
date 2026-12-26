import { afterEach, describe, expect, it } from "vitest";
import { TransferBlockersReader } from "../src/infra/database/dao/machines/transferBlockersReader";
import { seedAutomation } from "./automation-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { transferWorld, type TransferWorld } from "./work-transfer-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const blockersOf = (world: TransferWorld) => new TransferBlockersReader().read(world.setup.database, world.setup.taskId);

type Case = { name: string; seed: (world: TransferWorld) => Promise<unknown>; kind: string; label: string };

const IN_PROGRESS: Case[] = [
  { name: "a session opening", seed: (world) => world.session({ status: "opening" }), kind: "session", label: "Sessão abrindo" },
  { name: "a session running", seed: (world) => world.session({ status: "running" }), kind: "session", label: "Sessão rodando" },
  { name: "a session asking", seed: (world) => world.session({ status: "asking" }), kind: "session", label: "Sessão com pergunta aberta" },
  { name: "a session waiting for the person", seed: (world) => world.session({ status: "waiting" }), kind: "session", label: "Sessão parada à espera da pessoa" },
  { name: "an unconfirmed session", seed: (world) => world.session({ status: "unconfirmed" }), kind: "session", label: "Sessão sem confirmação" },
  { name: "an interrupted session with a queued message", seed: async (world) => world.queuedMessage((await world.session({ status: "interrupted" })).id), kind: "session", label: "Sessão interrompida com mensagem na fila" },
  { name: "a running plan", seed: (world) => world.plan("running"), kind: "plan", label: "Plano em execução" },
  { name: "a cycle reviewing", seed: (world) => world.cycle({ state: "reviewing" }), kind: "cycle", label: "Revisão em andamento" },
  { name: "a cycle fixing", seed: (world) => world.cycle({ state: "executing", kind: "qa" }), kind: "cycle", label: "QA em andamento" },
  { name: "a cycle with a pending action", seed: (world) => world.cycle({ state: "caveats", kind: "regression", pendingAction: "fix" }), kind: "cycle", label: "Regressão em andamento" },
  { name: "a publication running", seed: (world) => world.publication(), kind: "publication", label: "Publicação em andamento" },
  { name: "a queued guide", seed: (world) => world.guide("queued"), kind: "guide", label: "Guia de teste manual na fila" },
  { name: "a guide being generated", seed: (world) => world.guide("generating"), kind: "guide", label: "Guia de teste manual sendo gerado" },
];

const STOPPED: Array<Pick<Case, "name" | "seed">> = [
  { name: "an interrupted session with no queued message", seed: (world) => world.session({ status: "interrupted" }) },
  { name: "a paused plan", seed: (world) => world.plan("paused") },
  { name: "a cycle with caveats", seed: (world) => world.cycle({ state: "caveats" }) },
  { name: "a failed cycle", seed: (world) => world.cycle({ state: "failed" }) },
  { name: "an ended session", seed: (world) => world.session({ status: "ended" }) },
];

describe("what counts as in progress for a transfer", () => {
  it.each(IN_PROGRESS)("V-05a blocks on $name", async ({ seed, kind, label }) => {
    const world = await transferWorld();
    await seed(world);
    expect(await blockersOf(world)).toEqual([{ kind, label }]);
  });

  it.each(STOPPED)("V-05a does not block on $name", async ({ seed }) => {
    const world = await transferWorld();
    await seed(world);
    expect(await blockersOf(world)).toEqual([]);
  });
  it("blocks a running automation with the operator-facing label", async () => {
    const world = await transferWorld();
    await seedAutomation(world.setup, { state: "running" });
    expect(await blockersOf(world)).toEqual([{ kind: "automation", label: "Automação em andamento" }]);
  });
});
