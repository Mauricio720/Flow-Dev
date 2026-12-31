import type { MapEntity } from "./mapTypes";

export function sameEntity(left: MapEntity, right: MapEntity) {
  return JSON.stringify({ ...left, version: 0 }) === JSON.stringify({ ...right, version: 0 });
}
