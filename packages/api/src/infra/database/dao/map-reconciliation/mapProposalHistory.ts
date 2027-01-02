import { and, desc, eq, ne } from "drizzle-orm";
import type { MapProposalRecord } from "../../../../application/database/dao/mapReconciliationDao";
import type { ProposalHistory } from "../../../../application/services/map-reconciliation/priorProposals";
import type { Database } from "../../client";
import { taskMapProposals, taskMapReconciliations } from "../../schema";

export async function readProposalHistory(database: Database, reconciliation: { id: string; taskId: string }): Promise<ProposalHistory> {
  const [current, earlier] = await Promise.all([
    database.select().from(taskMapProposals).where(eq(taskMapProposals.reconciliationId, reconciliation.id)),
    database.select({ proposal: taskMapProposals }).from(taskMapProposals).innerJoin(taskMapReconciliations, eq(taskMapReconciliations.id, taskMapProposals.reconciliationId)).where(and(eq(taskMapReconciliations.taskId, reconciliation.taskId), ne(taskMapReconciliations.id, reconciliation.id))).orderBy(desc(taskMapReconciliations.createdAt), desc(taskMapReconciliations.id)),
  ]);
  return { current: current as MapProposalRecord[], earlierNewestFirst: earlier.map((row) => row.proposal as MapProposalRecord) };
}
