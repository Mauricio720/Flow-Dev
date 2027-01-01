import { initialOperation, type MapOperation, type TargetKind } from "@/features/issues/map-targets/targetModel";
import type { MapSelection, MapView } from "../mapContract";
import { connectionName, findItem } from "../mapNames";

export type IssueOrigin = { kind: TargetKind; itemId: string; name: string; operation: MapOperation };

export function issueOrigin(map: MapView, selected: MapSelection): IssueOrigin | null {
  if (!selected || selected.kind === "line") return null;
  const { entity, connection } = findItem(map, selected.id);
  if (entity) return { kind: "entity", itemId: entity.id, name: entity.name, operation: initialOperation(entity.state) };
  if (!connection) return null;
  return { kind: "connection", itemId: connection.id, name: connectionName(map, connection), operation: initialOperation(null) };
}
