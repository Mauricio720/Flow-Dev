import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { agentAccounts, taskAgentAccounts, taskMachines, taskTerminalMessages, taskTerminalRequests, taskWorktreeChoices } from "../src/infra/database/schema";
import { DrizzleWorkTransferDao } from "../src/infra/database/dao/machines/drizzleWorkTransferDao";
import { claimOrCheckMachine } from "../src/infra/database/dao/machines/claimOrCheckMachine";
import type { Database } from "../src/infra/database/client";
import { PERMISSION_PAYLOAD, insertPendingRequest, sessionRowOf } from "./session-interaction-support";
import { closeTaskFixture } from "./task-api-support";
import { sessionValues } from "./terminal-tracking-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { CASA, NOTEBOOK } from "./two-machines-support";
import { transferWorld, type TransferWorld } from "./work-transfer-support";
import { taskTerminalSessions } from "../src/infra/database/schema";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const LAST_SIGNAL = new Date("2026-11-20T10:00:00Z");

function transfer(world: TransferWorld, overrides: Partial<{ destinationHostId: string; version: number; force: boolean }> = {}) {
  const input = { taskId: world.setup.taskId, destinationHostId: NOTEBOOK, actorId: world.setup.ownerId, version: 1, force: false, ...overrides };
  return new DrizzleWorkTransferDao(world.setup.database).transfer(input);
}

async function ownerOf(world: TransferWorld) {
  const [owner] = await world.setup.database.select().from(taskMachines).where(eq(taskMachines.taskId, world.setup.taskId));
  return { hostId: owner!.hostId, version: owner!.version };
}

async function openSessionInCasaWhileTransferring(world: TransferWorld) {
  let transferred: ReturnType<typeof transfer> | undefined;
  await world.setup.database.transaction(async (tx) => {
    await claimOrCheckMachine(tx as unknown as Database, { taskId: world.setup.taskId, hostId: CASA, actorId: world.setup.ownerId });
    await tx.insert(taskTerminalSessions).values(sessionValues(world.setup, world.decisionId, { runtime: "flow_dev", hostId: CASA, status: "running" }) as never);
    transferred = transfer(world);
  });
  return transferred!;
}

async function chooseAccount(world: TransferWorld, hostId: string, provider: "claude" | "codex") {
  const [account] = await world.setup.database.insert(agentAccounts).values({ ownerUserId: world.setup.ownerId, hostId, provider, label: hostId, status: "logged_in" }).returning();
  await world.setup.database.insert(taskAgentAccounts).values({ taskId: world.setup.taskId, provider, accountId: account!.id, chosenBy: world.setup.ownerId });
}

describe("the transfer transaction", () => {
  it("V-05e refuses an old version, naming the current owner, and changes nothing", async () => {
    const world = await transferWorld();
    const session = await world.session({ status: "interrupted" });
    expect(await transfer(world, { version: 0 })).toEqual({ kind: "changed", hostId: CASA });
    expect(await ownerOf(world)).toEqual({ hostId: CASA, version: 1 });
    expect((await sessionRowOf(world.setup, session.id)).status).toBe("interrupted");
  });

  it("V-05f lets only one of two machines bring the work and tells the other who has it", async () => {
    const world = await transferWorld();
    const destinations = [NOTEBOOK, "escritorio:ana"];
    const outcomes = await Promise.all(destinations.map((destinationHostId) => transfer(world, { destinationHostId })));
    const winner = outcomes.findIndex((outcome) => outcome.kind === "transferred");
    expect(outcomes[1 - winner]).toEqual({ kind: "changed", hostId: destinations[winner] });
    expect(await ownerOf(world)).toEqual({ hostId: destinations[winner], version: 2 });
  });

  it("V-05g refuses when a session opens in the owner before the transaction, leaving it intact", async () => {
    const world = await transferWorld();
    const outcome = await openSessionInCasaWhileTransferring(world);
    expect(outcome).toMatchObject({ kind: "active", hostId: CASA, forceable: false, blockers: [{ kind: "session", label: "Sessão rodando" }] });
    expect(await ownerOf(world)).toEqual({ hostId: CASA, version: 1 });
    expect((await world.setup.database.select().from(taskTerminalSessions))[0]).toMatchObject({ status: "running", endReason: null });
  });

  it("V-06g ends the interrupted session at its last signal, cancels the question and leaves the note", async () => {
    const world = await transferWorld();
    const session = await world.session({ status: "interrupted", lastSignalAt: LAST_SIGNAL });
    await insertPendingRequest({ setup: world.setup, sessionId: session.id }, "permission", PERMISSION_PAYLOAD);
    expect(await transfer(world)).toEqual({ kind: "transferred", version: 2, fromHostId: CASA, forced: false, endedSessions: 1 });
    expect(await sessionRowOf(world.setup, session.id)).toMatchObject({ status: "ended", endReason: "machine_transfer", endedAt: LAST_SIGNAL, hostId: CASA });
    expect((await world.setup.database.select().from(taskTerminalRequests))[0]!.status).toBe("cancelled");
    expect(await world.setup.database.select().from(taskTerminalMessages)).toMatchObject([{ role: "system", content: "O trabalho foi trazido para notebook. Esta sessão foi encerrada." }]);
  });

  it("V-06e sends back to the default login only the account that belongs to another machine", async () => {
    const world = await transferWorld();
    await chooseAccount(world, CASA, "claude");
    await chooseAccount(world, NOTEBOOK, "codex");
    await transfer(world);
    expect((await world.setup.database.select().from(taskAgentAccounts)).map((choice) => choice.provider)).toEqual(["codex"]);
  });

  it("V-06j moves a work without worktree to worktree, even with sessions, and creates a missing choice", async () => {
    const world = await transferWorld();
    await world.session({ status: "ended" });
    await transfer(world);
    expect(await world.setup.database.select().from(taskWorktreeChoices)).toMatchObject([{ mode: "worktree" }]);
    await world.setup.database.delete(taskWorktreeChoices);
    await transfer(world, { destinationHostId: CASA, version: 2 });
    expect(await world.setup.database.select().from(taskWorktreeChoices)).toMatchObject([{ mode: "worktree", chosenByUserId: world.setup.ownerId }]);
  });
});
