import { and, asc, eq, isNotNull } from "drizzle-orm";
import type { MapProposalTriggerCandidate, MapProposalTriggerDao } from "../../../../application/database/dao/mapProposalTriggerDao";
import type { Database } from "../../client";
import { mapConnections, mapEntities, taskMachines, taskMapLinks, tasks } from "../../schema";

export class DrizzleMapProposalTriggerDao implements MapProposalTriggerDao {
  constructor(private readonly database: Database) {}
  async candidates(hostId: string): Promise<MapProposalTriggerCandidate[]> {
    const rows = await this.database.select({ taskId: taskMapLinks.taskId, projectId: tasks.projectId, linkId: taskMapLinks.id, entityRemovedAt: mapEntities.removedAt, connectionRemovedAt: mapConnections.removedAt }).from(taskMapLinks).innerJoin(taskMachines, eq(taskMachines.taskId, taskMapLinks.taskId)).innerJoin(tasks, eq(tasks.id, taskMapLinks.taskId)).leftJoin(mapEntities, eq(mapEntities.id, taskMapLinks.entityId)).leftJoin(mapConnections, eq(mapConnections.id, taskMapLinks.connectionId)).where(and(eq(taskMachines.hostId, hostId), isNotNull(taskMapLinks.taskId))).orderBy(asc(taskMapLinks.createdAt), asc(taskMapLinks.id));
    const candidates = new Map<string, MapProposalTriggerCandidate>();
    for (const row of rows) {
      const candidate = candidates.get(row.taskId) ?? { taskId: row.taskId, projectId: row.projectId, linkIds: [], removedLinkIds: [] };
      candidate.linkIds.push(row.linkId);
      if (row.entityRemovedAt ?? row.connectionRemovedAt) candidate.removedLinkIds.push(row.linkId);
      candidates.set(row.taskId, candidate);
    }
    return [...candidates.values()];
  }
}
