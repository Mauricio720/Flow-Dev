import { and, eq, max } from "drizzle-orm";
import type { MapContextDao, MapContextDelivery } from "../../../../application/database/dao/mapContextDao";
import { readMapContext } from "./mapContextRead";
import { taskMapContextDeliveries, taskMapContexts, tasks } from "../../schema";
import type { Database } from "../../client";

export class DrizzleMapContextDao implements MapContextDao {
  constructor(private readonly database: Database) {}
  assemble(taskId: string, projectId: string) { return readMapContext(this.database, taskId, projectId); }

  findOrCreateVersion(taskId: string, content: string, contentHash: string) {
    return this.database.transaction(async (tx) => {
      const database = tx as unknown as Database;
      const [task] = await database.select({ id: tasks.id }).from(tasks).where(eq(tasks.id, taskId)).for("update").limit(1);
      if (!task) throw new Error("Task not found while creating map context");
      const [existing] = await database.select({ contextId: taskMapContexts.id, number: taskMapContexts.number }).from(taskMapContexts).where(and(eq(taskMapContexts.taskId, taskId), eq(taskMapContexts.contentHash, contentHash))).limit(1);
      if (existing) return existing;
      const [last] = await database.select({ number: max(taskMapContexts.number) }).from(taskMapContexts).where(eq(taskMapContexts.taskId, taskId));
      const number = Number(last?.number ?? 0) + 1;
      const [created] = await database.insert(taskMapContexts).values({ taskId, number, contentHash, content }).returning({ contextId: taskMapContexts.id, number: taskMapContexts.number });
      return created!;
    });
  }

  async recordDelivery(input: MapContextDelivery) {
    const [delivery] = await this.database.insert(taskMapContextDeliveries).values({ contextId: input.contextId, sessionId: input.sessionId ?? null, operationId: input.operationId ?? null, missingGuides: [...new Set(input.missingGuides)] }).returning({ id: taskMapContextDeliveries.id });
    if (!delivery) throw new Error("Map context delivery was not recorded");
  }
}
