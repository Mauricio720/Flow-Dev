import { and, eq } from "drizzle-orm";
import type { AccountFailoverDao, AccountFailoverRecord } from "../../../../application/agent-accounts/accountFailoverDao";
import type { Database } from "../../client";
import { taskAccountFailover } from "../../schema";

const FIRST_VERSION = 1;
const NO_ROW_VERSION = 0;

export class DrizzleAccountFailoverDao implements AccountFailoverDao {
  constructor(private readonly database: Database) {}

  async find(taskId: string): Promise<AccountFailoverRecord | null> {
    const [row] = await this.database.select({ enabled: taskAccountFailover.enabled, version: taskAccountFailover.version }).from(taskAccountFailover).where(eq(taskAccountFailover.taskId, taskId)).limit(1);
    return row ?? null;
  }

  async save(input: { taskId: string; enabled: boolean; version: number; userId: string }): Promise<AccountFailoverRecord | "stale"> {
    const saved = input.version === NO_ROW_VERSION ? await this.insertFirst(input) : await this.update(input);
    return saved ?? "stale";
  }

  private async insertFirst(input: { taskId: string; enabled: boolean; userId: string }) {
    const [row] = await this.database.insert(taskAccountFailover).values({ taskId: input.taskId, enabled: input.enabled, updatedBy: input.userId, version: FIRST_VERSION }).onConflictDoNothing().returning({ enabled: taskAccountFailover.enabled, version: taskAccountFailover.version });
    return row;
  }

  private async update(input: { taskId: string; enabled: boolean; version: number; userId: string }) {
    const [row] = await this.database.update(taskAccountFailover).set({ enabled: input.enabled, updatedBy: input.userId, version: input.version + 1, updatedAt: new Date() }).where(and(eq(taskAccountFailover.taskId, input.taskId), eq(taskAccountFailover.version, input.version))).returning({ enabled: taskAccountFailover.enabled, version: taskAccountFailover.version });
    return row;
  }
}
