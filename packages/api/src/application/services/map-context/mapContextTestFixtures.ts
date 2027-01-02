import type { MapEntity } from "../../application-map/mapTypes";
import type { MapContextTarget } from "./mapContextTypes";

type EntityOverrides = Partial<Pick<MapEntity, "type" | "state" | "responsibility">>;

export function entity(id: string, name: string, overrides: EntityOverrides = {}): MapEntity {
  return { id, parentId: null, type: "backend", name, technology: "TypeScript", responsibility: "Recebe pedidos", state: "identified", codeRefs: [{ path: "src/api.ts", symbol: "route" }], version: 1, removedAt: null, ...overrides };
}

export function target(item: MapContextTarget["item"], overrides: Partial<MapContextTarget> = {}): MapContextTarget {
  return { number: 1, revision: 8, operation: "change", intent: "Alterar API", item, changed: false, place: ["System Design"], files: entity("api", "API").codeRefs, connections: [], guides: [], ...overrides };
}
