import { sql } from "drizzle-orm";
import { findFreeSpot, type Point } from "../../../../application/application-map/findFreeSpot";
import type { PlannedChange } from "../../../../application/application-map/planMapChanges";
import type { MapEntity, MapSnapshot } from "../../../../application/application-map/mapTypes";
import { mapPositions } from "../../schema";
import type { Tx } from "./mapChangeWriter";

type Level = Map<string, Point>;
type PlacementState = { levels: Map<string | null, Level>; links: Map<string, Set<string>>; previous: Map<string, Point>; restored: Set<string> };

export async function placeEntities(tx: Tx, snapshot: MapSnapshot, changes: PlannedChange[]) {
  const ids = placementIds(changes);
  if (!ids.length) return;
  const entities = new Map(snapshot.entities.filter((entity) => entity.removedAt === null).map((entity) => [entity.id, entity]));
  const state = placementState(snapshot, new Set(ids), entities);
  state.restored = new Set(changes.filter((change) => change.kind === "entity" && change.action === "restored").map((change) => change.id));
  const positions = positionChanges(ids, entities, state);
  if (!positions.length) return;
  await tx.insert(mapPositions).values(positions).onConflictDoUpdate({ target: [mapPositions.view, mapPositions.entityId], set: { x: sql`excluded.x`, y: sql`excluded.y` } });
}

function positionChanges(ids: string[], entities: Map<string, MapEntity>, state: PlacementState) {
  const pending = new Set(ids.filter((id) => entities.has(id)));
  const queue: string[] = [];
  const queued = new Set<string>();
  for (const id of pending) {
    const level = levelFor(state.levels, entities.get(id)!.parentId);
    if ([...(state.links.get(id) ?? [])].some((neighbor) => level.has(neighbor))) { queue.push(id); queued.add(id); }
  }
  const positions: { view: string; entityId: string; x: number; y: number }[] = [];
  let head = 0;
  while (pending.size) {
    const id = head < queue.length ? queue[head++]! : pending.values().next().value!;
    if (!pending.delete(id)) continue;
    positions.push({ view: "system_design", entityId: id, ...placeEntity(entities.get(id)!, state) });
    for (const neighbor of state.links.get(id) ?? []) {
      if (pending.has(neighbor) && !queued.has(neighbor)) { queue.push(neighbor); queued.add(neighbor); }
    }
  }
  return positions;
}

function placementIds(changes: PlannedChange[]) {
  return [...new Set(changes.filter((change) => {
    if (change.kind !== "entity" || !change.after) return false;
    if (change.action === "created" || change.action === "restored") return true;
    return change.action === "updated" && (change.before as MapEntity).parentId !== (change.after as MapEntity).parentId;
  }).map((change) => change.id))];
}

function placementState(snapshot: MapSnapshot, pending: Set<string>, entities: Map<string, MapEntity>): PlacementState {
  const levels = new Map<string | null, Level>();
  const previous = new Map(snapshot.positions.map((position) => [position.entityId, { x: position.x, y: position.y }]));
  for (const [id, point] of previous) {
    const entity = entities.get(id);
    if (entity && !pending.has(id)) levelFor(levels, entity.parentId).set(id, point);
  }
  const links = new Map<string, Set<string>>();
  for (const edge of snapshot.connections) {
    if (edge.removedAt !== null) continue;
    const source = entities.get(edge.sourceId);
    const target = entities.get(edge.targetId);
    if (!source || !target || source.parentId !== target.parentId) continue;
    addLink(links, source.id, target.id);
    addLink(links, target.id, source.id);
  }
  return { levels, links, previous, restored: new Set() };
}

function placeEntity(entity: MapEntity, state: PlacementState): Point {
  const level = levelFor(state.levels, entity.parentId);
  const occupied = [...level.values()];
  const neighbors = [...(state.links.get(entity.id) ?? [])].flatMap((id) => { const point = level.get(id); return point ? [point] : []; });
  let point = findFreeSpot({ occupied, neighbors });
  const previous = state.restored.has(entity.id) ? state.previous.get(entity.id) : undefined;
  if (previous && point.x === previous.x && point.y === previous.y) point = findFreeSpot({ occupied: [...occupied, previous], neighbors });
  level.set(entity.id, point);
  return point;
}

function levelFor(levels: Map<string | null, Level>, parentId: string | null): Level {
  let level = levels.get(parentId);
  if (!level) { level = new Map(); levels.set(parentId, level); }
  return level;
}

function addLink(links: Map<string, Set<string>>, id: string, neighbor: string) {
  let neighbors = links.get(id);
  if (!neighbors) { neighbors = new Set(); links.set(id, neighbors); }
  neighbors.add(neighbor);
}
