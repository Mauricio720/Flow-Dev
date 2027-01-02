import { and, eq, inArray, sql } from "drizzle-orm";
import type { Database } from "../../client";
import { taskMapProposalRuns, taskMapProposals } from "../../schema";

export async function restartOutdatedMapProposals(database: Database, input: { reconciliationId: string; linkIds: string[]; requestKey: string; requestedBy: string; hostId: string; agent: string; model: string; effort: string | null }) {
  await database.transaction(async (tx) => {
    const cleared = await tx.update(taskMapProposals).set({ decision: null, decisionReason: null, decidedBy: null, decidedAt: null, version: sql`${taskMapProposals.version} + 1` }).where(and(eq(taskMapProposals.reconciliationId, input.reconciliationId), inArray(taskMapProposals.linkId, input.linkIds))).returning({ linkId: taskMapProposals.linkId });
    const linkIds = cleared.map((proposal) => proposal.linkId);
    if (!linkIds.length) return;
    await tx.insert(taskMapProposalRuns).values({ reconciliationId: input.reconciliationId, linkIds, request: "Rever proposta após mudança no mapa.", requestKey: input.requestKey, requestedBy: input.requestedBy, hostId: input.hostId, agent: input.agent, model: input.model, effort: input.effort, state: "queued" }).onConflictDoNothing();
  });
}
