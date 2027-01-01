import { ROOT_LEVEL_NAME } from "@/features/application-map/mapCopy";
import type { MapEntity, MapView } from "@/features/application-map/mapContract";
import { levelTrail } from "@/features/application-map/mapLevels";

const PATH_SEPARATOR = " / ";

export function trailPath(trail: MapEntity[]) {
  return [ROOT_LEVEL_NAME, ...trail.map((entity) => entity.name)].join(PATH_SEPARATOR);
}

export function itemPath(map: MapView, levelId: string | null) {
  return trailPath(levelTrail(map, levelId));
}
