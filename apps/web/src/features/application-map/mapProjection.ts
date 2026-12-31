import type { MapConnection, MapEntity, MapView } from "./mapContract";
import { resolveEnd, type LevelEnd } from "./mapProjectionEnds";

export type MapLine = { id: string; sourceId: string; targetId: string; bothWays: boolean; connectionIds: string[] };
export type LevelProjection = { figures: MapEntity[]; outsiders: MapEntity[]; lines: MapLine[] };
type DrawnConnection = { connection: MapConnection; source: LevelEnd; target: LevelEnd };

export function activeEntities(map: Pick<MapView, "entities">) {
  return new Map(map.entities.filter((entity) => entity.removedAt === null).map((entity) => [entity.id, entity]));
}

export function projectLevel(map: MapView, levelId: string | null): LevelProjection {
  const entities = activeEntities(map);
  const figures = [...entities.values()].filter((entity) => entity.parentId === levelId);
  const drawn = map.connections.filter((connection) => connection.removedAt === null).flatMap((connection) => drawnConnection(entities, levelId, connection));
  const outsiderIds = new Set(drawn.flatMap(({ source, target }) => [source, target].filter((end) => !end.inside).map((end) => end.figureId)));
  return { figures, outsiders: [...outsiderIds].map((id) => entities.get(id)!), lines: drawLines(drawn) };
}

function drawnConnection(entities: Map<string, MapEntity>, levelId: string | null, connection: MapConnection): DrawnConnection[] {
  const source = resolveEnd(entities, levelId, connection.sourceId);
  const target = resolveEnd(entities, levelId, connection.targetId);
  if (!source || !target || source.figureId === target.figureId) return [];
  if (!source.inside && !target.inside) return [];
  return [{ connection, source, target }];
}

function drawLines(drawn: DrawnConnection[]) {
  const lines = new Map<string, MapLine>();
  for (const item of drawn) addToLines(lines, item);
  return [...lines.values()];
}

function addToLines(lines: Map<string, MapLine>, { connection, source, target }: DrawnConnection) {
  const isDirect = source.direct && target.direct;
  const id = isDirect ? connection.id : `pair:${[source.figureId, target.figureId].sort().join(":")}`;
  const bothWays = connection.direction === "both";
  const line = lines.get(id);
  if (!line) return void lines.set(id, { id, sourceId: source.figureId, targetId: target.figureId, bothWays, connectionIds: [connection.id] });
  line.connectionIds.push(connection.id);
  line.bothWays = line.bothWays || bothWays || line.sourceId !== source.figureId;
}
