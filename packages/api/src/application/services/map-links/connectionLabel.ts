import type { MapSnapshot } from "../../application-map/mapTypes";

export function connectionLabels(snapshot: MapSnapshot) {
  const names = new Map(snapshot.entities.map((entity) => [entity.id, entity.name]));
  return (connection: MapSnapshot["connections"][number]) => `${names.get(connection.sourceId) ?? "Origem"} → ${names.get(connection.targetId) ?? "Destino"}`;
}
