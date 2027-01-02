import { Buffer } from "node:buffer";
import { and, asc, eq, inArray } from "drizzle-orm";
import type { MapContextHistoryDao, MapContextHistoryVersion } from "../../../../application/database/dao/mapContextHistoryDao";
import { taskMapContextDeliveries, taskMapContexts, taskOperations, taskTerminalSessions, tasks } from "../../schema";
import type { Database } from "../../client";

export class DrizzleMapContextHistoryDao implements MapContextHistoryDao {
  constructor(private readonly database: Database) {}

  async byTask(projectId: string, taskId: string): Promise<MapContextHistoryVersion[] | null> {
    const [task] = await this.database.select({ id: tasks.id }).from(tasks).where(and(eq(tasks.id, taskId), eq(tasks.projectId, projectId))).limit(1);
    if (!task) return null;
    const versions = await this.database.select().from(taskMapContexts).where(eq(taskMapContexts.taskId, taskId)).orderBy(asc(taskMapContexts.number));
    if (!versions.length) return [];
    const deliveries = await this.database.select({ delivery: taskMapContextDeliveries, sessionPurpose: taskTerminalSessions.purpose, sessionRoute: taskTerminalSessions.route, operationKind: taskOperations.kind }).from(taskMapContextDeliveries)
      .leftJoin(taskTerminalSessions, eq(taskTerminalSessions.id, taskMapContextDeliveries.sessionId))
      .leftJoin(taskOperations, eq(taskOperations.id, taskMapContextDeliveries.operationId))
      .where(inArray(taskMapContextDeliveries.contextId, versions.map(({ id }) => id))).orderBy(asc(taskMapContextDeliveries.deliveredAt), asc(taskMapContextDeliveries.id));
    const byContext = new Map<string, MapContextHistoryVersion["deliveries"]>();
    for (const { delivery, sessionPurpose, sessionRoute, operationKind } of deliveries) {
      const purpose = operationKind ? (operationKind === "plan" ? "planning" : operationKind) : sessionPurpose === "route" ? routePurpose(sessionRoute) : sessionPurpose ?? "unknown";
      const items = byContext.get(delivery.contextId) ?? [];
      items.push({ deliveryId: delivery.id, purpose, sessionId: delivery.sessionId, operationId: delivery.operationId, deliveredAt: delivery.deliveredAt, missingGuides: delivery.missingGuides });
      byContext.set(delivery.contextId, items);
    }
    return versions.map((version) => ({ contextId: version.id, number: version.number, createdAt: version.createdAt, bytes: Buffer.byteLength(version.content, "utf8"), targets: (version.content.match(/^## \d+\./gmu) ?? []).length, deliveries: byContext.get(version.id) ?? [] }));
  }

  async content(projectId: string, taskId: string, number: number) {
    const [row] = await this.database.select({ content: taskMapContexts.content }).from(taskMapContexts).innerJoin(tasks, eq(tasks.id, taskMapContexts.taskId)).where(and(eq(tasks.projectId, projectId), eq(tasks.id, taskId), eq(taskMapContexts.number, number))).limit(1);
    return row?.content ?? null;
  }
}

function routePurpose(route: string | null) {
  if (route === "tech_spec") return "spec";
  return route ?? "unknown";
}
