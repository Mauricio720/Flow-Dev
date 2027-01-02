import { and, eq, isNull, sql } from "drizzle-orm";
import type { DecideMapProposal, MapProposalRecord } from "../../../../application/database/dao/mapReconciliationDao";
import type { Database } from "../../client";
import { taskMapProposals, taskMapReconciliations } from "../../schema";

export class MapDecisionWriter {
  constructor(private readonly database: Database) {}
  async decide(input: DecideMapProposal): Promise<MapProposalRecord | null> {
    const [updated] = await this.database.update(taskMapProposals).set({ decision: input.decision, decisionReason: input.decision === "accepted" ? null : input.reason?.trim(), decidedBy: input.actorId, decidedAt: input.at, removal: input.decision === "accepted" ? input.removal ?? null : null, version: sql`${taskMapProposals.version} + 1` }).from(taskMapReconciliations).where(and(eq(taskMapProposals.reconciliationId, taskMapReconciliations.id), eq(taskMapReconciliations.id, input.reconciliationId), eq(taskMapReconciliations.taskId, input.taskId), eq(taskMapReconciliations.projectId, input.projectId), eq(taskMapReconciliations.state, "open"), eq(taskMapProposals.linkId, input.linkId), isNull(taskMapProposals.settledAt), eq(taskMapProposals.version, input.version))).returning();
    return updated ? updated as MapProposalRecord : null;
  }
}
