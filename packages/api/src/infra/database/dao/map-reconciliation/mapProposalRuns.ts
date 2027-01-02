import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import type { CreateMapProposalRun, MapProposalRunRecord } from "../../../../application/database/dao/mapReconciliationDao";
import type { Database } from "../../client";
import { taskMapProposalRuns } from "../../schema";

export async function createMapProposalRun(database: Database, input: CreateMapProposalRun): Promise<MapProposalRunRecord | null> {
  try {
    const [run] = await database.insert(taskMapProposalRuns).values({ ...input, state: "queued" }).returning();
    return run as MapProposalRunRecord;
  } catch (error) {
    if (uniqueViolation(error)) return input.requestKey ? findRunByRequestKey(database, input.reconciliationId, input.requestKey) : null;
    throw error;
  }
}

async function findRunByRequestKey(database: Database, reconciliationId: string, requestKey: string) {
  const [run] = await database.select().from(taskMapProposalRuns).where(and(eq(taskMapProposalRuns.reconciliationId, reconciliationId), eq(taskMapProposalRuns.requestKey, requestKey))).limit(1);
  return (run as MapProposalRunRecord | undefined) ?? null;
}

export async function attachMapProposalSession(database: Database, input: { id: string; sessionId: string; revision: number }) {
  const rows = await database.update(taskMapProposalRuns).set({ sessionId: input.sessionId, state: "generating", revision: sql`${taskMapProposalRuns.revision} + 1` }).where(and(eq(taskMapProposalRuns.id, input.id), eq(taskMapProposalRuns.revision, input.revision), eq(taskMapProposalRuns.state, "queued"), isNull(taskMapProposalRuns.sessionId))).returning({ id: taskMapProposalRuns.id });
  return rows.length > 0;
}

export async function listActiveMapProposalRuns(database: Database, hostId: string): Promise<MapProposalRunRecord[]> {
  const rows = await database.select().from(taskMapProposalRuns).where(and(eq(taskMapProposalRuns.hostId, hostId), inArray(taskMapProposalRuns.state, ["queued", "generating"]))).orderBy(taskMapProposalRuns.createdAt);
  return rows as MapProposalRunRecord[];
}

function uniqueViolation(error: unknown) {
  const cause = (error as { cause?: { code?: string }; code?: string }).cause ?? error as { code?: string };
  return cause.code === "23505";
}
