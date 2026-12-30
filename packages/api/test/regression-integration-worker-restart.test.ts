import { afterEach, describe, expect, it } from "vitest";
import { createWorkBaseService } from "../src/infra/workBaseComposition";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { ScriptedSessionRuntime } from "../src/infra/terminal/scriptedSessionRuntime";
import { END, HELD, agentScript, decisionTable } from "./regression-integration-agent-support";
import { integrationWorld, type IntegrationWorld } from "./regression-integration-world-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

const TABLE = decisionTable([["src/a.ts", "combinado", "mantive as duas"]]);
const RESOLVED = { "src/a.ts": "export const value = 'base and work';\n" };

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

function restart(world: IntegrationWorld) {
  const runtime = new ScriptedSessionRuntime({ script: agentScript({}), resumeScript: [...HELD, ...END] });
  world.runtime = runtime;
  world.worker = world.build({ workerId: "worker-2", runtimes: { claude: runtime } });
  return runtime;
}

async function heldWorld() {
  const world = await integrationWorld();
  await world.until(async () => (await world.sessions()).length === 1);
  await world.tick(2);
  return { world, session: (await world.sessions())[0]! };
}

describe("reinício do serviço no meio da integração", () => {
  it("V-05m continua na mesma sessão, sem segunda sessão nem segundo registro", async () => {
    const { world, session } = await heldWorld();
    const [record] = await world.records();
    const runtime = restart(world);
    await world.tick(3);
    expect(await world.current()).toMatchObject({ state: "executing", stepRole: "integrate", executeSessionId: session.id, failure: null });
    expect(runtime.resumes).toMatchObject([{ sessionId: session.id }]);
    expect(await world.file("src/a.ts")).toContain("<<<<<<< ");
    await world.resolveAsAgent(session.id, RESOLVED, TABLE);
    await world.stateIs("approved");
    expect(await world.records()).toMatchObject([{ id: record!.id, result: "resolved" }]);
    expect(await world.executions()).toHaveLength(1);
  });

  it("V-05m não retoma a integração quando a própria sessão cai, e a pasta é restaurada", async () => {
    const world = await integrationWorld({ execute: () => [{ kind: "crash" }] });
    await world.stateIs("failed", "integrate");
    await world.tick(2);
    expect(await world.records()).toMatchObject([{ result: "failed" }]);
    expect(await world.file("src/a.ts")).toBe("export const value = 'work';\n");
  });

  it("V-05m falha e restaura quando a sessão não pode ser retomada depois do reinício", async () => {
    const { world } = await heldWorld();
    const runtime = new ScriptedSessionRuntime({ resumeFailure: new Error("conversa perdida") });
    world.worker = world.build({ workerId: "worker-2", runtimes: { claude: runtime } });
    await world.stateIs("failed", "integrate");
    await world.tick(2);
    expect(await world.records()).toMatchObject([{ result: "failed" }]);
    expect(await world.file("src/a.ts")).toBe("export const value = 'work';\n");
  });

  it("V-05n restaura e recomeça quando há registro resolving sem sessão, ficando com um só ativo", async () => {
    const world = await integrationWorld();
    const { taskId, ownerId, project } = world.setup;
    const before = await createWorkBaseService(world.setup.database, machineIdentity()).integrate({ taskId, projectId: project.id, cycleId: world.cycleId, round: 1, actorId: ownerId });
    expect(before.kind).toBe("conflict");
    expect(await world.sessions()).toHaveLength(0);
    restart(world);
    await world.until(async () => (await world.sessions()).length === 1);
    const records = await world.records();
    expect(records.filter((record) => record.result !== "failed")).toMatchObject([{ result: "resolving" }]);
    expect(records.map((record) => record.result)).toEqual(["failed", "resolving"]);
    expect(await world.file("src/a.ts")).toContain("<<<<<<< ");
  });
});
