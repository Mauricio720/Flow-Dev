import { and, desc, eq, sql } from "drizzle-orm";
import type { CreateMapProposalRun, EnsureMapReconciliation, MapReconciliationDao, MapReconciliationRecord } from "../../../../application/database/dao/mapReconciliationDao";
import type { Database } from "../../client";
import { projectMaps, taskMapReconciliations } from "../../schema";
import { attachMapProposalSession, createMapProposalRun, listActiveMapProposalRuns } from "./mapProposalRuns";
import { finishMapProposalRun } from "./finishMapProposalRun";
import { readMapReconciliation } from "./mapReconciliationRead";
import { MapDecisionWriter } from "./mapDecisionWriter";
import { concludeMapReconciliation } from "./mapConclusion";
import { restartOutdatedMapProposals } from "./outdatedTargets";
import { saveMapProposals } from "./saveMapProposals";
import { decideRemovedMapTargets, reopenMapReconciliation } from "./mapReconciliationLifecycle";

function currentRevision(projectId: string) {
  return sql<number>`coalesce((select ${projectMaps.revisionNumber} from ${projectMaps} where ${eq(projectMaps.projectId, projectId)}), 0)`;
}

export class DrizzleMapReconciliationDao implements MapReconciliationDao {
  private readonly decisions: MapDecisionWriter;
  constructor(private readonly database: Database) { this.decisions = new MapDecisionWriter(database); }
  async ensureForTree(input: EnsureMapReconciliation) {
    const [created] = await this.database.insert(taskMapReconciliations).values({ ...input, revisionFrom: input.revisionFrom ?? currentRevision(input.projectId), state: "open" }).onConflictDoNothing().returning();
    if (created) return created as MapReconciliationRecord;
    const [existing] = await this.database.select().from(taskMapReconciliations).where(and(eq(taskMapReconciliations.taskId, input.taskId), eq(taskMapReconciliations.codeTree, input.codeTree))).limit(1);
    if (!existing) throw new Error("A reconciliação não pôde ser lida após a criação.");
    return existing as MapReconciliationRecord;
  }
  createRun(input: CreateMapProposalRun) { return createMapProposalRun(this.database, input); }
  attachSession(input: { id: string; sessionId: string; revision: number }) { return attachMapProposalSession(this.database, input); }
  finishRun(input: { id: string; state: "ready" | "failed"; reason?: string | null; revision: number }) { return finishMapProposalRun(this.database, input); }
  listActiveByHost(hostId: string) { return listActiveMapProposalRuns(this.database, hostId); }
  saveProposals(input: Parameters<MapReconciliationDao["saveProposals"]>[0]) { return saveMapProposals(this.database, input); }
  decideRemovedTargets(input: Parameters<MapReconciliationDao["decideRemovedTargets"]>[0]) { return decideRemovedMapTargets(this.database, input); }
  reopen(reconciliationId: string) { return reopenMapReconciliation(this.database, reconciliationId); }
  decideProposal(input: Parameters<MapReconciliationDao["decideProposal"]>[0]) { return this.decisions.decide(input); }
  conclude(input: Parameters<MapReconciliationDao["conclude"]>[0]) { return concludeMapReconciliation(this.database, input); }
  restartOutdated(input: Parameters<MapReconciliationDao["restartOutdated"]>[0]) { return restartOutdatedMapProposals(this.database, input); }
  read(input: { taskId: string; projectId: string; codeTree: string }) { return readMapReconciliation(this.database, input); }
  async readLatest(input: { taskId: string; projectId: string }) {
    const [latest] = await this.database.select({ codeTree: taskMapReconciliations.codeTree }).from(taskMapReconciliations).where(and(eq(taskMapReconciliations.taskId, input.taskId), eq(taskMapReconciliations.projectId, input.projectId))).orderBy(desc(taskMapReconciliations.createdAt)).limit(1);
    return latest ? readMapReconciliation(this.database, { ...input, codeTree: latest.codeTree }) : null;
  }
}
