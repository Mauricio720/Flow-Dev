import { eq, sql } from "drizzle-orm";
import type { TransferOutcome, WorkTransferDao, WorkTransferInput } from "../../../../application/database/dao/workTransferDao";
import { machineName } from "../../../../application/services/machines/machineName";
import { transferReason } from "../../../../application/services/machines/transferCopy";
import type { Database } from "../../client";
import { taskMachines } from "../../schema";
import { DrizzleSessionHostDao } from "../terminal/drizzleSessionHostDao";
import { TransferBlockersReader } from "./transferBlockersReader";
import { endOpenSessions, hasInterruptedSession } from "./transferSessions";
import { adjustWorkSettings, hasAccountsElsewhere } from "./transferSettings";
import { moveStages } from "./transferStages";

type Owner = typeof taskMachines.$inferSelect;

export class DrizzleWorkTransferDao implements WorkTransferDao {
  constructor(private readonly database: Database) {}

  transfer(input: WorkTransferInput) {
    return this.database.transaction((tx) => transferWithin(tx as unknown as Database, input));
  }

  blockers(taskId: string) {
    return new TransferBlockersReader().read(this.database, taskId);
  }

  async noticeFacts(input: { taskId: string; destinationHostId: string }) {
    const interruptedSessions = await hasInterruptedSession(this.database, input.taskId);
    return { interruptedSessions, accountsElsewhere: await hasAccountsElsewhere(this.database, input) };
  }
}

async function transferWithin(database: Database, input: WorkTransferInput): Promise<TransferOutcome> {
  const [owner] = await database.select().from(taskMachines).where(eq(taskMachines.taskId, input.taskId)).for("update");
  if (!owner) return { kind: "changed", hostId: null };
  if (owner.hostId === input.destinationHostId) return { kind: "already_here", version: owner.version };
  if (owner.version !== input.version) return { kind: "changed", hostId: owner.hostId };
  const blockers = await new TransferBlockersReader().read(database, input.taskId);
  const { online } = await new DrizzleSessionHostDao(database).presence(owner.hostId);
  if (blockers.length > 0 && (online || !input.force)) return { kind: "active", hostId: owner.hostId, blockers, forceable: !online };
  return moveWork(database, input, { owner, forced: blockers.length > 0 });
}

async function moveWork(database: Database, input: WorkTransferInput, { owner, forced }: { owner: Owner; forced: boolean }): Promise<TransferOutcome> {
  const at = new Date();
  const name = machineName(input.destinationHostId, owner.hostId);
  const endedSessions = await endOpenSessions(database, { taskId: input.taskId, name, at });
  await moveStages(database, { taskId: input.taskId, hostId: input.destinationHostId, actorId: input.actorId, reason: transferReason(name), at, forced });
  await adjustWorkSettings(database, { taskId: input.taskId, destinationHostId: input.destinationHostId, actorId: input.actorId, at });
  const version = owner.version + 1;
  await database.update(taskMachines).set({ hostId: input.destinationHostId, version, assignedBy: input.actorId, assignedAt: sql`now()` }).where(eq(taskMachines.taskId, input.taskId));
  return { kind: "transferred", version, fromHostId: owner.hostId, forced, endedSessions };
}
