import type { ReadReference } from "./mapReferences";
import type { MapSnapshot } from "./mapTypes";

export function snapshotReferences(snapshot: MapSnapshot): ReadReference[] {
  return [
    ...snapshot.entities.map(({ id, version }) => ({ alias: id, kind: "entity" as const, id, version })),
    ...snapshot.connections.map(({ id, version }) => ({ alias: id, kind: "connection" as const, id, version })),
  ];
}
