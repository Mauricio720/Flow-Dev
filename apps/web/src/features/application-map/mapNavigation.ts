import type { MapWorkspaceState } from "./hooks/useMapWorkspace";
import type { MapEntity, MapView } from "./mapContract";
import { levelOfItem } from "./mapLevels";
import { findItem } from "./mapNames";

export function mapNavigation(map: MapView, { openLevel, select, overlays }: MapWorkspaceState) {
  return {
    open(levelId: string | null) {
      select(null);
      openLevel(levelId);
    },
    goTo(entity: MapEntity) {
      openLevel(entity.parentId);
      select({ kind: "entity", id: entity.id });
    },
    openItem(itemId: string) {
      overlays.uncoverCanvas();
      openLevel(levelOfItem(map, itemId));
      select({ kind: findItem(map, itemId).entity ? "entity" : "connection", id: itemId });
    },
  };
}
