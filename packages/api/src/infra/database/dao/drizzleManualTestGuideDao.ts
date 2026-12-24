import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import type { ManualTestGuideDao, ManualTestGuideRecord, NewManualTestGuide } from "../../../application/database/dao/manualTestGuideDao";
import type { Database } from "../client";
import { taskManualTestGuides } from "../schema";
import { claimOrCheckMachine } from "./machines/claimOrCheckMachine";
import { ConsoleWorkMachineLog } from "../../../application/services/machines/workMachineLog";

export class DrizzleManualTestGuideDao implements ManualTestGuideDao {
  constructor(private readonly database: Database) {}

  async insert(input: NewManualTestGuide) {
    try {
      const result = await this.database.transaction(async (tx) => {
        const database = tx as unknown as Database;
        const claim = await claimOrCheckMachine(database, { taskId: input.taskId, hostId: input.hostId, actorId: input.actorId });
        const [row] = await database.insert(taskManualTestGuides).values({ ...input, startedAt: input.state === "generating" ? new Date() : null }).returning();
        return { row, claimed: claim.claimed };
      });
      if (result.claimed) new ConsoleWorkMachineLog().claimed({ taskId: input.taskId, hostId: input.hostId, actorId: input.actorId });
      return result.row as ManualTestGuideRecord;
    } catch (error) {
      if (isActiveGuideConflict(error)) return null;
      throw error;
    }
  }

  async attachSession(input: { id: string; sessionId: string; revision: number }) {
    const rows = await this.database.update(taskManualTestGuides).set({ sessionId: input.sessionId, revision: sql`${taskManualTestGuides.revision} + 1` }).where(and(eq(taskManualTestGuides.id, input.id), eq(taskManualTestGuides.revision, input.revision), eq(taskManualTestGuides.state, "generating"), isNull(taskManualTestGuides.sessionId))).returning({ id: taskManualTestGuides.id });
    return rows.length > 0;
  }

  finishReady(input: { id: string; content: string; prepare: ManualTestGuideRecord["prepareSteps"]; revision: number }) {
    return this.finish(input, { state: "ready", content: input.content, prepareSteps: input.prepare, reason: null });
  }

  finishFailed(input: { id: string; reason: string; revision: number }) {
    return this.finish(input, { state: "failed", reason: input.reason, finishedAt: new Date() });
  }

  async findLatest(taskId: string) {
    return this.findOne(taskId, desc(taskManualTestGuides.createdAt));
  }

  async findLatestReady(taskId: string) {
    return this.findOne(taskId, desc(taskManualTestGuides.createdAt), eq(taskManualTestGuides.state, "ready"));
  }

  async findFirst(taskId: string) {
    return this.findOne(taskId, asc(taskManualTestGuides.createdAt));
  }

  async listGeneratingByHost(hostId: string) {
    const rows = await this.database.select().from(taskManualTestGuides).where(and(eq(taskManualTestGuides.hostId, hostId), eq(taskManualTestGuides.state, "generating"))).orderBy(asc(taskManualTestGuides.createdAt));
    return rows as ManualTestGuideRecord[];
  }

  async promoteQueued(taskId: string) {
    try {
      const [row] = await this.database.update(taskManualTestGuides).set({ state: "generating", startedAt: sql`now()`, revision: sql`${taskManualTestGuides.revision} + 1` }).where(and(eq(taskManualTestGuides.taskId, taskId), eq(taskManualTestGuides.state, "queued"), sql`not exists (select 1 from task_manual_test_guides active where active.task_id = ${taskId} and active.state = 'generating')`)).returning();
      return row ? row as ManualTestGuideRecord : null;
    } catch (error) {
      if (isActiveGuideConflict(error)) return null;
      throw error;
    }
  }

  private async findOne(taskId: string, order: ReturnType<typeof desc>, state?: ReturnType<typeof eq>) {
    const [row] = await this.database.select().from(taskManualTestGuides).where(and(eq(taskManualTestGuides.taskId, taskId), state)).orderBy(order).limit(1);
    return row ? row as ManualTestGuideRecord : null;
  }

  private async finish(input: { id: string; revision: number }, values: Partial<typeof taskManualTestGuides.$inferInsert>) {
    const rows = await this.database.update(taskManualTestGuides).set({ ...values, finishedAt: new Date(), revision: sql`${taskManualTestGuides.revision} + 1` }).where(and(eq(taskManualTestGuides.id, input.id), eq(taskManualTestGuides.revision, input.revision), eq(taskManualTestGuides.state, "generating"))).returning({ id: taskManualTestGuides.id });
    return rows.length > 0;
  }
}

function isActiveGuideConflict(error: unknown) {
  const cause = (error as { cause?: { code?: string }; code?: string }).cause ?? error as { code?: string };
  return cause.code === "23505";
}
