import { and, asc, eq, sql } from "drizzle-orm";
import type { ReviewFixBatchDao, ReviewFixBatchInput, ReviewFixBatchRow, ReviewFixLabelRow } from "../../../../application/database/dao/reviewFixBatchDao";
import type { Database } from "../../client";
import { taskReviewCycles, taskReviewFixBatches, taskReviewFixLabels } from "../../schema";
import { advanceReviewFixBatch } from "./drizzleReviewFixBatchAdvance";

function labelRow(row: typeof taskReviewFixLabels.$inferSelect): ReviewFixLabelRow {
  return { label: row.label, agent: row.agent as ReviewFixLabelRow["agent"], model: row.model, effort: row.effort, chosen: row.chosen, sessionId: row.sessionId };
}

function batchRow(row: typeof taskReviewFixBatches.$inferSelect): ReviewFixBatchRow {
  return { ...row, state: row.state as ReviewFixBatchRow["state"] };
}

export class DrizzleReviewFixBatchDao implements ReviewFixBatchDao {
  constructor(private readonly database: Database) {}

  async saveChosenLabels(input: Parameters<ReviewFixBatchDao["saveChosenLabels"]>[0]) {
    if (input.labels.length === 0) return;
    await this.database.insert(taskReviewFixLabels).values(input.labels.map(({ label, choice }) => ({ cycleId: input.cycleId, label, agent: choice.agent, model: choice.model, effort: choice.effort, chosen: true })));
  }

  async saveBatches(input: { cycleId: string; round: number; batches: ReviewFixBatchInput[] }) {
    if (input.batches.length === 0) return;
    await this.database.insert(taskReviewFixBatches).values(input.batches.map((batch) => ({ ...batch, cycleId: input.cycleId, round: input.round }))).onConflictDoNothing({ target: [taskReviewFixBatches.cycleId, taskReviewFixBatches.round, taskReviewFixBatches.position] });
  }

  async fixLabel(input: { cycleId: string; label: string }) {
    const [row] = await this.database.select().from(taskReviewFixLabels).where(and(eq(taskReviewFixLabels.cycleId, input.cycleId), eq(taskReviewFixLabels.label, input.label))).limit(1);
    return row ? labelRow(row) : null;
  }

  async ensureLabel(input: Parameters<ReviewFixBatchDao["ensureLabel"]>[0]) {
    await this.database.insert(taskReviewFixLabels).values({ cycleId: input.cycleId, label: input.label, agent: input.choice.agent, model: input.choice.model, effort: input.choice.effort, chosen: false }).onConflictDoNothing({ target: [taskReviewFixLabels.cycleId, taskReviewFixLabels.label] });
    return (await this.fixLabel({ cycleId: input.cycleId, label: input.label }))!;
  }

  async setLabelSession(input: { cycleId: string; label: string; sessionId: string }) {
    await this.database.update(taskReviewFixLabels).set({ sessionId: input.sessionId }).where(and(eq(taskReviewFixLabels.cycleId, input.cycleId), eq(taskReviewFixLabels.label, input.label)));
  }

  async startBatch(input: Parameters<ReviewFixBatchDao["startBatch"]>[0]) {
    await this.database.transaction(async (tx) => {
      await tx.update(taskReviewFixBatches).set({ state: "running", sessionId: input.sessionId, startedAt: input.at, finishedAt: null }).where(and(eq(taskReviewFixBatches.id, input.batchId), eq(taskReviewFixBatches.cycleId, input.cycleId), sql`${taskReviewFixBatches.state} in ('pending','running')`));
      await tx.update(taskReviewCycles).set({ executeSessionId: input.sessionId }).where(eq(taskReviewCycles.id, input.cycleId));
    });
  }

  async failBatchHandover(input: Parameters<ReviewFixBatchDao["failBatchHandover"]>[0]) {
    await this.database.transaction(async (tx) => {
      await tx.update(taskReviewFixBatches).set({ state: "done", finishedAt: input.at }).where(and(eq(taskReviewFixBatches.id, input.finishedBatchId), eq(taskReviewFixBatches.cycleId, input.cycleId), eq(taskReviewFixBatches.state, "running")));
      await tx.update(taskReviewFixBatches).set({ state: "running", sessionId: null, startedAt: input.at, finishedAt: null }).where(and(eq(taskReviewFixBatches.id, input.nextBatchId), eq(taskReviewFixBatches.cycleId, input.cycleId), eq(taskReviewFixBatches.state, "pending")));
    });
  }

  async replaceRunningBatchSession(input: Parameters<ReviewFixBatchDao["replaceRunningBatchSession"]>[0]) {
    await this.database.update(taskReviewFixBatches).set({ sessionId: input.sessionId, startedAt: input.at }).where(and(eq(taskReviewFixBatches.id, input.batchId), eq(taskReviewFixBatches.cycleId, input.cycleId), eq(taskReviewFixBatches.state, "running")));
  }

  advanceBatch(input: Parameters<ReviewFixBatchDao["advanceBatch"]>[0]) {
    return advanceReviewFixBatch(this.database, input);
  }

  async finishBatch(input: Parameters<ReviewFixBatchDao["finishBatch"]>[0]) {
    await this.database.update(taskReviewFixBatches).set({ state: "done", finishedAt: input.at }).where(and(eq(taskReviewFixBatches.id, input.batchId), eq(taskReviewFixBatches.cycleId, input.cycleId), eq(taskReviewFixBatches.state, "running")));
  }

  async skipPending(cycleId: string) {
    await this.database.update(taskReviewFixBatches).set({ state: "skipped" }).where(and(eq(taskReviewFixBatches.cycleId, cycleId), sql`${taskReviewFixBatches.state} in ('pending','running')`));
  }

  async listLabels(cycleId: string) {
    const rows = await this.database.select().from(taskReviewFixLabels).where(eq(taskReviewFixLabels.cycleId, cycleId)).orderBy(sql`${taskReviewFixLabels.label} collate "C"`);
    return rows.map(labelRow);
  }

  async listBatches(cycleId: string) {
    const rows = await this.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.cycleId, cycleId)).orderBy(asc(taskReviewFixBatches.round), asc(taskReviewFixBatches.position));
    return rows.map(batchRow);
  }

  async runningBatch(cycleId: string) {
    const [row] = await this.database.select().from(taskReviewFixBatches).where(and(eq(taskReviewFixBatches.cycleId, cycleId), eq(taskReviewFixBatches.state, "running"))).limit(1);
    return row ? batchRow(row) : null;
  }
}
