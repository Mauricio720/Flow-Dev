import type { LinkedIssueView, MapLinkItem } from "../../database/dao/mapLinkDao";

export function mapLinkItemView(item: MapLinkItem) {
  return { id: item.id, kind: item.entityId ? "entity" as const : "connection" as const, itemId: item.entityId ?? item.connectionId, name: item.itemName, type: item.itemType, state: item.itemRemoved ? "Removed" as const : "active" as const, itemState: item.itemRemoved ? null : item.itemState, levelId: item.itemRemoved ? null : item.levelId, operation: item.operation, intent: item.intent, baseRevision: item.baseRevision, version: item.version, createdByUserId: item.createdByUserId, updatedByUserId: item.updatedByUserId, createdByName: item.createdByName, updatedByName: item.updatedByName, createdAt: item.createdAt.toISOString(), updatedAt: item.updatedAt.toISOString() };
}

export function linkedIssueView(item: LinkedIssueView) {
  return { id: item.link.id, taskId: item.link.taskId, issueNumber: item.issueNumber, title: item.issueTitle, url: item.issueUrl, operation: item.link.operation, intent: item.link.intent, progress: item.progress, operatorName: item.operatorName, createdAt: item.createdAt.toISOString() };
}
