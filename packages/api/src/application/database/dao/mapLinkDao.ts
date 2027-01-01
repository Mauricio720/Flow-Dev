import type { WorkProgress } from "../../services/assigned-issues/workProgressContracts";

export type MapLinkTarget = { kind: "entity" | "connection"; itemId: string; operation: "create" | "change" | "remove" | "investigate"; intent: string };
export type MapLinkRecord = { id: string; taskId: string; mapId: string; entityId: string | null; connectionId: string | null; operation: string; intent: string; baseRevision: number; version: number; createdByUserId: string; updatedByUserId: string; createdAt: Date; updatedAt: Date };
export type MapLinkMutationInput = { projectId: string; taskId: string; actorUserId: string; target: MapLinkTarget };
export type MapLinkItem = MapLinkRecord & { createdByName: string | null; updatedByName: string | null; itemState: string | null; itemName: string | null; itemType: string | null; itemRemoved: boolean; levelId: string | null };
export type LinkedIssueView = { link: MapLinkRecord; issueNumber: number; issueTitle: string; issueUrl: string; createdAt: Date; operatorName: string | null; progress: WorkProgress };

export interface MapLinkDao {
  add(input: MapLinkMutationInput): Promise<MapLinkRecord>;
  update(input: MapLinkMutationInput & { linkId: string; expectedVersion: number }): Promise<MapLinkRecord>;
  remove(input: { projectId: string; taskId: string; actorUserId: string; linkId: string; expectedVersion: number }): Promise<void>;
  byTask(input: { projectId: string; taskId: string }): Promise<{ items: MapLinkItem[]; mapHasItems: boolean }>;
  byItem(input: { projectId: string; kind: "entity" | "connection"; itemId: string; cursor?: string; limit: number }): Promise<{ items: LinkedIssueView[]; nextCursor: string | null }>;
}
