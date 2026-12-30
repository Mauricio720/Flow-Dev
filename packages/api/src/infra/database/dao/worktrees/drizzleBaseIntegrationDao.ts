import { and, desc, eq } from "drizzle-orm";
import type { BaseIntegrationDao, BaseIntegrationFile, BaseIntegrationMoment, BaseIntegrationRecord, ConflictingPullRequest, FinishBaseIntegration, NewBaseIntegration } from "../../../../application/database/dao/baseIntegrationDao";
import { taskBaseIntegrations } from "../../schema/tasks/baseIntegrations";
import type { Database } from "../../client";
import { listAbandonedIntegrations } from "./listAbandonedIntegrations";

export class DrizzleBaseIntegrationDao implements BaseIntegrationDao {
  constructor(private readonly database: Database) {}

  async insert(input: NewBaseIntegration) {
    const [record] = await this.database.insert(taskBaseIntegrations).values(input as never).onConflictDoNothing().returning();
    if (record) return mapRecord(record);
    return await this.openForTask(input.taskId) ? "already_resolving" : Promise.reject(new Error("Could not insert base integration record"));
  }

  async finish(input: FinishBaseIntegration) {
    const { id, finishedAt = new Date(), ...changes } = input;
    const [record] = await this.database.update(taskBaseIntegrations).set({ ...changes, finishedAt }).where(and(eq(taskBaseIntegrations.id, id), eq(taskBaseIntegrations.result, "resolving"))).returning();
    return record ? mapRecord(record) : null;
  }

  async setFiles({ id, ...changes }: { id: string; files: BaseIntegrationFile[]; baseSha?: string; backupRef?: string; mergedTree?: string }) {
    await this.database.update(taskBaseIntegrations).set(changes).where(eq(taskBaseIntegrations.id, id));
  }

  async setPullRequests(input: { id: string; pullRequests: ConflictingPullRequest[] | null }) {
    await this.database.update(taskBaseIntegrations).set({ pullRequests: input.pullRequests }).where(eq(taskBaseIntegrations.id, input.id));
  }

  async openForTask(taskId: string) {
    const [record] = await this.database.select().from(taskBaseIntegrations).where(and(eq(taskBaseIntegrations.taskId, taskId), eq(taskBaseIntegrations.result, "resolving"))).orderBy(desc(taskBaseIntegrations.createdAt)).limit(1);
    return record ? mapRecord(record) : null;
  }

  listAbandonedForHost(hostId: string) {
    return listAbandonedIntegrations(this.database, hostId);
  }

  async latest(input: { taskId: string; moment: BaseIntegrationMoment }) {
    const [record] = await this.database.select().from(taskBaseIntegrations).where(and(eq(taskBaseIntegrations.taskId, input.taskId), eq(taskBaseIntegrations.moment, input.moment))).orderBy(desc(taskBaseIntegrations.createdAt)).limit(1);
    return record ? mapRecord(record) : null;
  }

  async listForCycle(cycleId: string) {
    const records = await this.database.select().from(taskBaseIntegrations).where(eq(taskBaseIntegrations.cycleId, cycleId)).orderBy(desc(taskBaseIntegrations.createdAt));
    return records.map(mapRecord);
  }

  async idsForTask(taskId: string) {
    const records = await this.database.select({ id: taskBaseIntegrations.id }).from(taskBaseIntegrations).where(eq(taskBaseIntegrations.taskId, taskId));
    return records.map(({ id }) => id);
  }
}

function mapRecord(record: typeof taskBaseIntegrations.$inferSelect): BaseIntegrationRecord {
  return { ...record, moment: record.moment as BaseIntegrationMoment, result: record.result as BaseIntegrationRecord["result"], files: record.files as BaseIntegrationFile[], extraFiles: record.extraFiles as string[], pullRequests: record.pullRequests as ConflictingPullRequest[] | null };
}
