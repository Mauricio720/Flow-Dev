import type { MapSnapshot } from "../../../../application/application-map/mapTypes";

export function mapItemNames(snapshot: MapSnapshot): Record<string, string> {
  const entities = Object.fromEntries(snapshot.entities.map((entity) => [entity.id, entity.name]));
  const connections = snapshot.connections.map((item) => [item.id, `${entities[item.sourceId] ?? "?"} → ${entities[item.targetId] ?? "?"}`]);
  return { ...entities, ...Object.fromEntries(connections) };
}
