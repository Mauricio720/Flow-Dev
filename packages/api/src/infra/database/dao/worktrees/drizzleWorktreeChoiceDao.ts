import { and, desc, eq, isNull } from "drizzle-orm";
import type { SaveWorktreeChoice, WorktreeChoiceDao, WorktreeChoiceState } from "../../../../application/database/dao/worktreeChoiceDao";
import type { WorktreeMode } from "../../../../application/worktrees/worktreeChoice";
import type { Database } from "../../client";
import { taskBaseIntegrations, taskTerminalSessions, taskWorktreeChoices, users } from "../../schema";

async function hasOpenedSession(database: Database, taskId: string) {
  const filter = and(eq(taskTerminalSessions.taskId, taskId), isNull(taskTerminalSessions.launchFailedAt));
  const [row] = await database.select({ id: taskTerminalSessions.id }).from(taskTerminalSessions).where(filter).limit(1);
  return row !== undefined;
}

export async function readWorktreeChoiceState(database: Database, taskId: string): Promise<WorktreeChoiceState> {
  const [joined] = await database.select({ row: taskWorktreeChoices, name: users.name, displayName: users.displayName }).from(taskWorktreeChoices).leftJoin(users, eq(users.id, taskWorktreeChoices.removedBy)).where(eq(taskWorktreeChoices.taskId, taskId)).limit(1);
  const opened = await hasOpenedSession(database, taskId);
  const [integration] = await database.select({ result: taskBaseIntegrations.result, failure: taskBaseIntegrations.failure, baseBranch: taskBaseIntegrations.baseBranch }).from(taskBaseIntegrations).where(and(eq(taskBaseIntegrations.taskId, taskId), eq(taskBaseIntegrations.moment, "start"))).orderBy(desc(taskBaseIntegrations.createdAt)).limit(1);
  const row = joined?.row;
  const choice = row ? { mode: row.mode as WorktreeMode, chosenByUserId: row.chosenByUserId, chosenAt: row.chosenAt, removedAt: row.removedAt, removedBy: row.removedBy } : null;
  const baseStart = integration?.result === "unavailable" ? { kind: "unverified" as const, baseBranch: integration.baseBranch } : integration?.result === "kept_local" && integration.failure === "diverged" ? { kind: "diverged" as const, baseBranch: integration.baseBranch } : null;
  return { choice, opened, removedAt: row?.removedAt ?? null, removedBy: row?.removedBy ?? null, removedByName: joined?.displayName ?? joined?.name ?? null, baseStart };
}

export class DrizzleWorktreeChoiceDao implements WorktreeChoiceDao {
  constructor(private readonly database: Database) {}

  state(taskId: string) {
    return readWorktreeChoiceState(this.database, taskId);
  }

  saveBeforeFirstSession(input: SaveWorktreeChoice) {
    return this.database.transaction(async (tx) => {
      const database = tx as unknown as Database;
      if (await hasOpenedSession(database, input.taskId)) return false;
      const values = { taskId: input.taskId, mode: input.mode, chosenByUserId: input.actorId, chosenAt: input.at };
      await database.insert(taskWorktreeChoices).values(values).onConflictDoUpdate({ target: taskWorktreeChoices.taskId, set: { mode: values.mode, chosenByUserId: values.chosenByUserId, chosenAt: values.chosenAt } });
      return true;
    });
  }

  async markRemoved(input: { taskId: string; actorId: string; at: Date }) {
    const rows = await this.database.update(taskWorktreeChoices).set({ removedAt: input.at, removedBy: input.actorId }).where(and(eq(taskWorktreeChoices.taskId, input.taskId), isNull(taskWorktreeChoices.removedAt))).returning({ taskId: taskWorktreeChoices.taskId });
    return rows.length > 0;
  }
}
