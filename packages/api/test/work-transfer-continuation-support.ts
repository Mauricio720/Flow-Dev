import { rm } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { eq, sql } from "drizzle-orm";
import { DrizzleSessionHostDao } from "../src/infra/database/dao/terminal/drizzleSessionHostDao";
import { taskMachines, taskTerminalSessions, terminalSessionHosts } from "../src/infra/database/schema";
import { ScriptedSessionRuntime, type ScriptedRuntimeOptions } from "../src/infra/terminal/scriptedSessionRuntime";
import { createWorkMachineController } from "../src/infra/workTransferComposition";
import type { WorkerWorld } from "./session-worker-support";
import { HARNESS_NOW, workAuthorizationFor } from "./terminal-harness";
import { NOTEBOOK, checkoutsForMachines } from "./two-machines-support";
import { committedClone } from "./worktree-support";

export async function endAllSessions(world: Pick<WorkerWorld, "setup">) {
  await world.setup.database.update(taskTerminalSessions).set({ status: "ended", endedAt: new Date() });
}

export async function silenceMachines(world: Pick<WorkerWorld, "setup">, seconds: number) {
  await world.setup.database.update(terminalSessionHosts).set({ lastSeenAt: sql`now() - make_interval(secs => ${seconds})`, heartbeatAt: sql`now() - make_interval(secs => ${seconds})` });
}

export async function bringToNotebook(world: Pick<WorkerWorld, "setup" | "clone">, options: { force?: boolean; clone?: string } = {}) {
  const { database, taskId, ownerId, sessionId } = world.setup;
  const projectId = world.setup.project.id;
  const clone = options.clone ?? await committedClone();
  await checkoutsForMachines(database).notebook.save({ userId: ownerId, projectId, path: clone, verifiedAt: new Date() });
  await new DrizzleSessionHostDao(database).beat({ hostId: NOTEBOOK, workerId: "notebook-worker", heartbeatAt: HARNESS_NOW });
  const [owner] = await database.select().from(taskMachines).where(eq(taskMachines.taskId, taskId));
  const { workAuthorization } = workAuthorizationFor(world.setup);
  const controller = createWorkMachineController(database, { hostId: NOTEBOOK, workAuthorization });
  await controller.transfer({ userId: ownerId, sessionId }, { projectId, taskId, version: owner!.version, force: options.force ?? false, withoutRemote: true });
  await rm(world.clone, { recursive: true, force: true });
  return { clone, worktree: join(dirname(clone), `${basename(clone)}-worktrees`, "issue-41") };
}

export function notebookWorker(world: Pick<WorkerWorld, "build" | "clock">, script: ScriptedRuntimeOptions["script"]) {
  const runtime = new ScriptedSessionRuntime({ script });
  const worker = world.build({ hostId: NOTEBOOK, workerId: "notebook-worker", runtimes: { claude: runtime } });
  const tick = async () => {
    const drift = Date.now() - world.clock.now().getTime();
    world.clock.advance(Math.max(drift, 0) + 1_000);
    await worker.supervisor.tick();
    for (let round = 0; round < 3; round += 1) {
      await Promise.all([...runtime.runners.values()].map((runner) => runner.settled()));
      await worker.idle();
    }
  };
  return { worker, runtime, tick };
}
