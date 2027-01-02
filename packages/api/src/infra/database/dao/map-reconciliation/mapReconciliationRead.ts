import { and, asc, desc, eq } from "drizzle-orm";
import type { MapProposalRecord, MapProposalRunRecord, MapReconciliationRecord } from "../../../../application/database/dao/mapReconciliationDao";
import type { Database } from "../../client";
import { taskMapProposalRuns, taskMapProposals, taskMapReconciliations } from "../../schema";

export async function readMapReconciliation(database: Database, input: { taskId: string; projectId: string; codeTree: string }) {
  const [reconciliation] = await database.select().from(taskMapReconciliations).where(and(eq(taskMapReconciliations.taskId, input.taskId), eq(taskMapReconciliations.projectId, input.projectId), eq(taskMapReconciliations.codeTree, input.codeTree))).limit(1);
  if (!reconciliation) return null;
  const [run] = await database.select().from(taskMapProposalRuns).where(eq(taskMapProposalRuns.reconciliationId, reconciliation.id)).orderBy(desc(taskMapProposalRuns.createdAt)).limit(1);
  const proposals = await database.select().from(taskMapProposals).where(eq(taskMapProposals.reconciliationId, reconciliation.id)).orderBy(asc(taskMapProposals.id));
  return { reconciliation: reconciliation as MapReconciliationRecord, run: (run as MapProposalRunRecord | undefined) ?? null, proposals: proposals as MapProposalRecord[] };
}
