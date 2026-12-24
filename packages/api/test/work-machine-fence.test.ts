import { afterEach, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { DrizzleWorkTransferDao } from "../src/infra/database/dao/machines/drizzleWorkTransferDao";
import { notificationInbox, taskMachines, taskTerminalMessages, taskTerminalSessions, tasks, terminalSessionHosts } from "../src/infra/database/schema";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { requestsOf, sessionRowOf } from "./session-interaction-support";
import { brokerWorld, cycle, type WorkerWorld } from "./session-worker-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { NOTEBOOK } from "./two-machines-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const QUESTION = [{ question: "Qual?", header: "Q", multiSelect: false, options: [{ label: "A", description: "a" }, { label: "B", description: "b" }] }];
const TRANSFER_NOTE = "O trabalho foi trazido para notebook. Esta sessão foi encerrada.";

async function forceAway(world: WorkerWorld) {
  const { database, taskId, ownerId } = world.setup;
  await database.update(terminalSessionHosts).set({ lastSeenAt: sql`now() - make_interval(secs => 300)` }).where(eq(terminalSessionHosts.hostId, machineIdentity()));
  const outcome = await new DrizzleWorkTransferDao(database).transfer({ taskId, destinationHostId: NOTEBOOK, actorId: ownerId, version: 1, force: true });
  expect(outcome).toMatchObject({ kind: "transferred", forced: true });
}

async function moveToAnotherWork(world: WorkerWorld, sessionId: string) {
  const { database, project, ownerId } = world.setup;
  const taskId = crypto.randomUUID();
  await database.insert(tasks).values({ id: taskId, projectId: project.id, authorUserId: ownerId, repositoryId: "202", repositoryNodeId: "R_202", status: "draft_ready", version: 1, title: "Outra" });
  await database.insert(taskMachines).values({ taskId, hostId: machineIdentity(), assignedBy: ownerId });
  await database.update(taskTerminalSessions).set({ taskId }).where(eq(taskTerminalSessions.id, sessionId));
}

async function systemNotesOf(world: WorkerWorld, sessionId: string) {
  const messages = await world.setup.database.select().from(taskTerminalMessages).where(eq(taskTerminalMessages.sessionId, sessionId));
  return messages.filter((message) => message.role === "system").map((message) => message.content);
}

describe("the previous owner coming back with a live agent", () => {
  it("V-07a abandons the agent and keeps the session ended by the transfer, without new note or notification", async () => {
    const world = await brokerWorld([{ kind: "ask", questions: QUESTION }]);
    const id = await world.open();
    await cycle(world);
    await forceAway(world);
    const notifications = await world.setup.database.select().from(notificationInbox);
    await cycle(world);
    await cycle(world);
    expect(world.runtime.runnerOf(id).closed).toBe(true);
    expect(world.worker.registry.ids()).toEqual([]);
    expect(await sessionRowOf(world.setup, id)).toMatchObject({ status: "ended", endReason: "machine_transfer" });
    expect((await requestsOf(world.setup, id)).map((request) => request.status)).toEqual(["cancelled"]);
    expect(await systemNotesOf(world, id)).toEqual([TRANSFER_NOTE]);
    expect(await world.setup.database.select().from(notificationInbox)).toEqual(notifications);
    expect(world.log.events("info")).toContain("work_machine.fenced");
  });

  it("V-07d keeps the agent of another work of the same machine running", async () => {
    const world = await brokerWorld([{ kind: "wait_message" }]);
    const moved = await world.open();
    const kept = await world.open();
    await cycle(world);
    await moveToAnotherWork(world, kept);
    await forceAway(world);
    await cycle(world);
    expect(world.runtime.runnerOf(moved).closed).toBe(true);
    expect(world.runtime.runnerOf(kept).closed).toBe(false);
    expect(world.worker.registry.ids()).toEqual([kept]);
  });
});
