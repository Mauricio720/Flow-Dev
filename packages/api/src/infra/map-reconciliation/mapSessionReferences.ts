import type { SessionReference } from "../../application/database/dao/mapReconciliationDao";
import type { MapSnapshot } from "../../application/application-map/mapTypes";
import { mapPromptIndex } from "../application-map/mapPromptIndex";

type Link = { id: string; entityId: string | null; connectionId: string | null };

export function mapSessionReferences(snapshot: MapSnapshot, links: Link[]): SessionReference[] {
  const linkedIds = new Set(links.flatMap((link) => [link.entityId, link.connectionId].filter((id): id is string => id !== null)));
  return [...mapPromptIndex(snapshot, linkedIds), ...links.flatMap((link, index) => targetReference(snapshot, link, `t${index + 1}`))];
}

function targetReference(snapshot: MapSnapshot, link: Link, alias: string): SessionReference[] {
  const id = link.entityId ?? link.connectionId;
  const item = snapshot.entities.find((entity) => entity.id === id) ?? snapshot.connections.find((connection) => connection.id === id);
  if (!item || item.removedAt !== null) return [];
  return [{ alias, kind: link.entityId ? "entity" : "connection", id: item.id, version: item.version, linkId: link.id }];
}
