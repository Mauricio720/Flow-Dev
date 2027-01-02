import { and, eq, inArray, sql } from "drizzle-orm";
import type { Database } from "../../client";
import { taskMapLinks, taskMapProposalRuns, taskMapProposals, taskMapReconciliations } from "../../schema";
import type { Tx } from "../application-map/mapChangeWriter";

type Finish = { id: string; state: "ready" | "failed"; reason?: string | null; revision: number };

export function finishMapProposalRun(database: Database, input: Finish) {
  return database.transaction(async (tx) => {
    const [run] = await tx.update(taskMapProposalRuns).set({ state: input.state, reason: input.reason ?? null, revision: sql`${taskMapProposalRuns.revision} + 1`, updatedAt: new Date() }).where(and(eq(taskMapProposalRuns.id, input.id), eq(taskMapProposalRuns.revision, input.revision), inArray(taskMapProposalRuns.state, ["queued", "generating"]))).returning({ reconciliationId: taskMapProposalRuns.reconciliationId, linkIds: taskMapProposalRuns.linkIds });
    if (run && input.state === "failed") await openTargetsForManualDecision(tx, run);
    return Boolean(run);
  });
}

async function openTargetsForManualDecision(tx: Tx, run: { reconciliationId: string; linkIds: string[] | null }) {
  const links = await tx.select({ id: taskMapLinks.id }).from(taskMapLinks).innerJoin(taskMapReconciliations, eq(taskMapReconciliations.taskId, taskMapLinks.taskId)).where(eq(taskMapReconciliations.id, run.reconciliationId));
  const targets = links.filter((link) => !run.linkIds || run.linkIds.includes(link.id));
  if (targets.length) await tx.insert(taskMapProposals).values(targets.map((link) => ({ reconciliationId: run.reconciliationId, linkId: link.id }))).onConflictDoNothing();
}
