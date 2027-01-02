import type { ConcludeMapReconciliation, MapReconciliationConclusion } from "../../../../application/database/dao/mapReconciliationDao";
import type { Database } from "../../client";
import { and, asc, eq, inArray } from "drizzle-orm";
import { taskMapLinks, taskMapProposals, taskMapProposalRuns } from "../../schema";
import type { Tx } from "../application-map/mapChangeWriter";
import { MapConclusionError } from "./mapConclusionErrors";
import { storedConclusion } from "./mapConclusionSummary";
import { writeConclusion } from "./mapConclusionWrite";
import { lockConclusionMap, lockConclusionRecord, lockConclusionTask } from "./mapConclusionLocks";

export async function concludeMapReconciliation(database: Database, input: ConcludeMapReconciliation): Promise<MapReconciliationConclusion> {
  return database.transaction(async (tx) => {
    await lockConclusionTask(tx, input);
    const map = await lockConclusionMap(tx, input.projectId);
    const reconciliation = await lockConclusionRecord(tx, input);
    const { proposals, undecided } = await readDecisions(tx, { taskId: input.taskId, reconciliationId: reconciliation.id });
    if (reconciliation.state === "concluded" && !undecided) return storedConclusion(tx, { reconciliation, mapId: map.id });
    if (reconciliation.version !== input.version || reconciliation.codeTree !== input.currentCodeTree) throw incomplete("A reconciliação ou o código mudaram.");
    if (undecided || await hasActiveRun(tx, reconciliation.id)) throw incomplete("Ainda há alvos sem decisão ou uma sessão ativa.");
    return writeConclusion(tx, { input, map, reconciliation, proposals });
  });
}

async function readDecisions(tx: Tx, scope: { taskId: string; reconciliationId: string }) {
  const [links, proposals] = await Promise.all([tx.select({ id: taskMapLinks.id }).from(taskMapLinks).where(eq(taskMapLinks.taskId, scope.taskId)).orderBy(asc(taskMapLinks.createdAt), asc(taskMapLinks.id)), tx.select().from(taskMapProposals).where(eq(taskMapProposals.reconciliationId, scope.reconciliationId))]);
  const undecided = links.some((link) => !proposals.some((proposal) => proposal.linkId === link.id && proposal.decision !== null));
  return { proposals, undecided };
}

async function hasActiveRun(tx: Tx, reconciliationId: string) {
  const [active] = await tx.select({ id: taskMapProposalRuns.id }).from(taskMapProposalRuns).where(and(eq(taskMapProposalRuns.reconciliationId, reconciliationId), inArray(taskMapProposalRuns.state, ["queued", "generating"]))).limit(1);
  return Boolean(active);
}

function incomplete(message: string) { return new MapConclusionError("map_reconciliation_incomplete", message); }
