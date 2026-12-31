import type { MapSnapshot } from "../../application-map/mapTypes";

export type MapKnownVersion = { revision: number; layout: number };

export function isKnownVersion(current: MapKnownVersion, known?: MapKnownVersion) {
  return known?.revision === current.revision && known.layout === current.layout;
}

export function unchangedView(archived: boolean) {
  return { changed: false as const, readOnlyReason: readOnlyReason(archived) };
}

export function mapView(snapshot: MapSnapshot, known?: MapKnownVersion, archived = false) {
  if (isKnownVersion(snapshot, known)) return unchangedView(archived);
  return { changed: true as const, ...snapshot, readOnlyReason: readOnlyReason(archived) };
}

function readOnlyReason(archived: boolean) {
  return archived ? "O repositório está arquivado." : null;
}
