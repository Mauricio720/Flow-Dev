import type { Operation } from "../../application-map/mapOperations";
import type { ReadReference } from "../../application-map/mapReferences";

export type SessionReference = ReadReference & { linkId?: string };

export type MapReconciliationRecord = { id: string; taskId: string; projectId: string; codeTree: string; state: "open" | "concluded"; notes: string; revisionFrom: number; revisionTo: number | null; version: number; createdAt: Date; updatedAt: Date };
export type MapProposalRunRecord = { id: string; reconciliationId: string; linkIds: string[] | null; request: string; requestKey: string | null; requestedBy: string | null; hostId: string; sessionId: string | null; itemReferences: SessionReference[]; agent: string; model: string; effort: string | null; state: "queued" | "generating" | "ready" | "failed"; reason: string | null; revision: number; createdAt: Date; updatedAt: Date };
export type MapProposalRecord = { id: string; reconciliationId: string; linkId: string; outcome: string | null; operations: Operation[]; itemVersions: Record<string, number>; removal: unknown; explanation: string | null; decision: string | null; decisionReason: string | null; decidedBy: string | null; decidedAt: Date | null; settledAt: Date | null; version: number };
export type MapProposalWrite = Pick<MapProposalRecord, "linkId" | "outcome" | "operations" | "itemVersions" | "explanation" | "decision" | "decisionReason" | "decidedBy" | "decidedAt">;
export type DecideMapProposal = { taskId: string; projectId: string; reconciliationId: string; linkId: string; version: number; decision: "accepted" | "rejected" | "unchanged"; reason: string | null; listHash: string | null; actorId: string; at: Date; removal?: unknown };
export type ConcludeMapReconciliation = { taskId: string; projectId: string; reconciliationId: string; version: number; actorId: string; currentCodeTree: string; at: Date };
export type MapReconciliationConclusion = { revisionFrom: number; revisionTo: number; applied: number; removed: number; decisions: { accepted: number; rejected: number; unchanged: number }; alreadyConcluded: boolean };
export type EnsureMapReconciliation = { taskId: string; projectId: string; codeTree: string; revisionFrom?: number };
export type CreateMapProposalRun = { reconciliationId: string; linkIds: string[] | null; request: string; requestKey?: string | null; requestedBy?: string | null; hostId: string; agent: string; model: string; effort: string | null };
export type MapReconciliationRead = { reconciliation: MapReconciliationRecord; run: MapProposalRunRecord | null; proposals: MapProposalRecord[] };

export interface MapReconciliationDao {
  ensureForTree(input: EnsureMapReconciliation): Promise<MapReconciliationRecord>;
  createRun(input: CreateMapProposalRun): Promise<MapProposalRunRecord | null>;
  attachSession(input: { id: string; sessionId: string; revision: number }): Promise<boolean>;
  finishRun(input: { id: string; state: "ready" | "failed"; reason?: string | null; revision: number }): Promise<boolean>;
  listActiveByHost(hostId: string): Promise<MapProposalRunRecord[]>;
  saveProposals(input: { reconciliationId: string; runId: string; notes: string; proposals: MapProposalWrite[]; missingLinkIds?: string[]; missingReason?: string }): Promise<boolean>;
  decideRemovedTargets(input: { reconciliationId: string; linkIds: string[]; at: Date }): Promise<void>;
  reopen(reconciliationId: string): Promise<void>;
  decideProposal(input: DecideMapProposal): Promise<MapProposalRecord | null>;
  conclude(input: ConcludeMapReconciliation): Promise<MapReconciliationConclusion>;
  restartOutdated(input: { reconciliationId: string; linkIds: string[]; requestKey: string; requestedBy: string; hostId: string; agent: string; model: string; effort: string | null }): Promise<void>;
  read(input: { taskId: string; projectId: string; codeTree: string }): Promise<MapReconciliationRead | null>;
  readLatest(input: { taskId: string; projectId: string }): Promise<MapReconciliationRead | null>;
}
