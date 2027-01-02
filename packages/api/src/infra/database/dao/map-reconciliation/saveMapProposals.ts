import { and, eq, sql } from "drizzle-orm";
import type { MapReconciliationDao } from "../../../../application/database/dao/mapReconciliationDao";
import type { Database } from "../../client";
import type { Tx } from "../application-map/mapChangeWriter";
import { taskMapProposalRuns, taskMapProposals, taskMapReconciliations } from "../../schema";

type Save = Parameters<MapReconciliationDao["saveProposals"]>[0];

export function saveMapProposals(database: Database, input: Save) {
  return database.transaction(async (tx) => {
    if (!await finishReportedRun(tx, input)) return false;
    for (const proposal of input.proposals) await upsertProposal(tx, input.reconciliationId, proposal);
    const missing = input.missingLinkIds ?? [];
    if (missing.length) await tx.insert(taskMapProposals).values(missing.map((linkId) => ({ reconciliationId: input.reconciliationId, linkId }))).onConflictDoNothing();
    await appendNotes(tx, input);
    return true;
  });
}

async function finishReportedRun(tx: Tx, input: Save) {
  const missing = input.missingLinkIds ?? [];
  const outcome = missing.length ? { state: "failed", reason: input.missingReason ?? null, linkIds: missing } : { state: "ready", reason: null };
  const finished = await tx.update(taskMapProposalRuns).set({ ...outcome, revision: sql`${taskMapProposalRuns.revision} + 1`, updatedAt: new Date() }).where(and(eq(taskMapProposalRuns.id, input.runId), eq(taskMapProposalRuns.reconciliationId, input.reconciliationId), eq(taskMapProposalRuns.state, "generating"))).returning({ id: taskMapProposalRuns.id });
  return finished.length > 0;
}

async function upsertProposal(tx: Tx, reconciliationId: string, proposal: Save["proposals"][number]) {
  const { linkId, ...content } = proposal;
  await tx.insert(taskMapProposals).values({ ...content, linkId, reconciliationId }).onConflictDoUpdate({ target: [taskMapProposals.reconciliationId, taskMapProposals.linkId], set: { ...content, removal: null, version: sql`${taskMapProposals.version} + 1` } });
}

async function appendNotes(tx: Tx, input: Save) {
  const [stored] = await tx.select({ notes: taskMapReconciliations.notes }).from(taskMapReconciliations).where(eq(taskMapReconciliations.id, input.reconciliationId));
  const notes = [...new Set([...(stored?.notes ?? "").split("\n"), ...input.notes.split("\n")].filter(Boolean))];
  await tx.update(taskMapReconciliations).set({ notes: notes.join("\n"), updatedAt: new Date() }).where(eq(taskMapReconciliations.id, input.reconciliationId));
}
