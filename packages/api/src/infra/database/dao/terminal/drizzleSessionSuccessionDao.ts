import { eq } from "drizzle-orm";
import type { SessionSuccessionDao, SucceedInput, SucceedResult } from "../../../../application/database/dao/sessionSuccessionDao";
import { FINAL_SESSION_STATUSES, type TerminalSessionStatus } from "../../../../application/terminal/terminalSessionStatus";
import type { Database } from "../../client";
import { taskTerminalSessions } from "../../schema";
import { relinkSessionOwners } from "./successionOwnerRelinks";
import { claimOrCheckMachine } from "../machines/claimOrCheckMachine";
import { copyMapContextDelivery } from "../map-context/successorDelivery";

const sessions = taskTerminalSessions;
const OPENING_STATUS = "opening";
const ENDED_STATUS = "ended";

type SessionRow = typeof sessions.$inferSelect;

function successorValues(old: SessionRow, input: SucceedInput) {
  const { successor, at } = input;
  return { id: successor.id, taskId: old.taskId, projectId: old.projectId, userId: old.userId, planningDecisionId: old.planningDecisionId, route: old.route, requestKey: successor.requestKey, checkoutPath: old.checkoutPath, branch: old.branch, dirty: old.dirty, runtime: old.runtime, permissionMode: old.permissionMode, hostId: old.hostId, purpose: old.purpose, planItemId: old.planItemId, agent: old.agent, model: old.model, effort: old.effort, reviewCycleId: old.reviewCycleId, agentAccountId: successor.agentAccountId, continuesSessionId: old.id, status: OPENING_STATUS, preparedAt: at, openedAt: at, lastSignalAt: at };
}

function oldSessionChanges(input: SucceedInput) {
  const final = { status: input.oldStatus, endRequestedAt: null, interruptRequestedAt: null };
  if (input.oldStatus === ENDED_STATUS) return { ...final, endedAt: input.at, endReason: input.reason };
  return { ...final, launchFailedAt: input.at, launchError: input.reason };
}

export class DrizzleSessionSuccessionDao implements SessionSuccessionDao {
  constructor(private readonly database: Database) {}

  succeed(input: SucceedInput): Promise<SucceedResult> {
    return this.database.transaction(async (tx) => {
      const database = tx as unknown as Database;
      const [candidate] = await database.select({ taskId: sessions.taskId, userId: sessions.userId, hostId: sessions.hostId }).from(sessions).where(eq(sessions.id, input.oldSessionId)).limit(1);
      if (candidate?.hostId) await claimOrCheckMachine(database, { taskId: candidate.taskId, hostId: candidate.hostId, actorId: candidate.userId });
      const [old] = await database.select().from(sessions).where(eq(sessions.id, input.oldSessionId)).for("update");
      if (!old || FINAL_SESSION_STATUSES.has(old.status as TerminalSessionStatus)) return "already_succeeded";
      const [existing] = await database.select({ id: sessions.id }).from(sessions).where(eq(sessions.continuesSessionId, old.id)).limit(1);
      if (existing) return "already_succeeded";
      await database.insert(sessions).values(successorValues(old, input));
      await copyMapContextDelivery(database, { oldSessionId: old.id, successorId: input.successor.id });
      await database.update(sessions).set(oldSessionChanges(input)).where(eq(sessions.id, old.id));
      await relinkSessionOwners(database, { oldSessionId: old.id, successorId: input.successor.id });
      return { successorId: input.successor.id };
    });
  }
}
