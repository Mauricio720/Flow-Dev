import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { DrizzleAgentAccountDao } from "../src/infra/database/dao/agent-accounts/drizzleAgentAccountDao";
import { DrizzleSessionMessageDao } from "../src/infra/database/dao/terminal/drizzleSessionMessageDao";
import { DrizzleSessionStatusDao } from "../src/infra/database/dao/terminal/drizzleSessionStatusDao";
import { DrizzleTerminalSessionDao } from "../src/infra/database/dao/terminal/drizzleTerminalSessionDao";
import { taskAgentAccounts, taskTerminalSessions } from "../src/infra/database/schema";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { SessionExitHandling } from "../src/application/services/terminal/sessionExit";
import { SessionHandleRegistry } from "../src/application/services/terminal/sessionHandleRegistry";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { cycle, workerWorld } from "./session-worker-support";
import { realRecorder, recordedDeliveries } from "./support/notificationPoints";
import { taskTerminalMessages } from "../src/infra/database/schema";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const limitDetail = "You've hit your 5-hour limit · resets 8:30pm";

async function selectPersonalAccount(world: Awaited<ReturnType<typeof workerWorld>>) {
  const accounts = new DrizzleAgentAccountDao(world.setup.database);
  const account = await accounts.insert({ ownerUserId: world.setup.ownerId, hostId: machineIdentity(), provider: "claude", label: "Pessoal" });
  await world.setup.database.insert(taskAgentAccounts).values({ taskId: world.setup.taskId, provider: "claude", accountId: account.id, chosenBy: world.setup.ownerId, version: 1 });
  return account.id;
}

async function recordExit(world: Awaited<ReturnType<typeof workerWorld>>, sessionId: string, outcome: { kind: "crashed" | "failed"; detail?: string; limit?: true }) {
  const notifications = realRecorder(world.setup.database);
  const sessions = new DrizzleTerminalSessionDao(world.setup.database, notifications);
  const session = await sessions.findById(sessionId);
  if (!session) throw new Error("Session fixture missing");
  const exit = new SessionExitHandling({ sessions, status: new DrizzleSessionStatusDao(world.setup.database), messages: new DrizzleSessionMessageDao(world.setup.database), cancellation: { cancelAll: async () => [] }, registry: new SessionHandleRegistry(), now: world.clock.now, log: world.log, accounts: new DrizzleAgentAccountDao(world.setup.database), notifications });
  await exit.handle(session, outcome);
}

describe("session interruption notification points", () => {
  it("V-02a records EV-20 with the account usage notice after a session crashes", async () => {
    const world = await workerWorld();
    const accountId = await selectPersonalAccount(world);
    const id = await world.open();
    await world.setup.database.update(taskTerminalSessions).set({ agentAccountId: accountId }).where(eq(taskTerminalSessions.id, id));
    await recordExit(world, id, { kind: "crashed", detail: limitDetail, limit: true });
    const rows = await recordedDeliveries(world.setup.database);
    expect(rows.map((row) => row.kind)).toEqual(["EV-20"]);
    expect(rows[0]!.content.detail).toMatchObject({ kind: "text", text: expect.stringContaining("Libera às 20:30") });
    expect(rows.some((row) => row.kind === "EV-21")).toBe(false);
    expect(await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, id))).toMatchObject([{ status: "interrupted" }]);
  });

  it("V-02b records EV-20 when a usage limit prevents a session from opening", async () => {
    const world = await workerWorld();
    const accountId = await selectPersonalAccount(world);
    const id = await world.open();
    await world.setup.database.update(taskTerminalSessions).set({ agentAccountId: accountId }).where(eq(taskTerminalSessions.id, id));
    await recordExit(world, id, { kind: "failed", detail: limitDetail, limit: true });
    const rows = await recordedDeliveries(world.setup.database);
    expect(rows.map((row) => row.kind)).toEqual(["EV-20"]);
    expect(rows[0]!.content.detail).toEqual({ kind: "text", text: "Limite de uso da conta Pessoal atingido. Libera às 20:30; tente de novo depois disso ou use outra conta." });
    const notes = await world.setup.database.select({ content: taskTerminalMessages.content }).from(taskTerminalMessages).where(eq(taskTerminalMessages.sessionId, id));
    expect(notes.map((note) => note.content)).toContain("Limite de uso da conta Pessoal atingido. Libera às 20:30; tente de novo depois disso ou use outra conta.");
  });

  it("V-02c records EV-21 without detail when a session crashes for another reason", async () => {
    const world = await workerWorld({ script: [{ kind: "crash" }] });
    await world.open();
    await cycle(world);
    const rows = await recordedDeliveries(world.setup.database);
    expect(rows.map((row) => row.kind)).toEqual(["EV-21"]);
    expect(rows[0]!.content).not.toHaveProperty("detail");
  });

  it("V-02d records EV-21 when a restarted worker recovers an orphan", async () => {
    const world = await workerWorld({ script: [{ kind: "wait_message" }] });
    const id = await world.open();
    await cycle(world);
    await world.worker.registry.abandonAll();
    const restarted = world.build({ workerId: "worker-2" });
    await restarted.supervisor.tick();
    const rows = await recordedDeliveries(world.setup.database);
    expect(rows.map((row) => row.kind)).toEqual(["EV-21"]);
    expect(rows[0]!.content).not.toHaveProperty("detail");
    expect(await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, id))).toMatchObject([{ status: "interrupted" }]);
  });

  it("V-02e records no notification when the operator interrupts a session", async () => {
    const world = await workerWorld({ script: [{ kind: "wait_message" }] });
    const id = await world.open();
    await cycle(world);
    await world.harness.caller.session.interrupt({ projectId: world.setup.project.id, taskId: world.setup.taskId, sessionId: id });
    await cycle(world);
    expect(await recordedDeliveries(world.setup.database)).toEqual([]);
    expect(await world.setup.database.select().from(taskTerminalMessages).where(eq(taskTerminalMessages.sessionId, id))).toHaveLength(1);
  });
});
