import type { MapView } from "@/features/application-map/mapContract";
import { mapSearchIndex, normalized, type MapSearchResult } from "./mapSearchIndex";

export type { MapSearchResult } from "./mapSearchIndex";

export function searchMapItems(map: MapView, text: string): MapSearchResult[] {
  const query = normalized(text.trim());
  if (!query) return [];
  return mapSearchIndex(map).filter((entry) => entry.searchable.some((value) => value.includes(query))).map((entry) => entry.item);
}
