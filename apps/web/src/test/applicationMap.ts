import type { MapConnection, MapEntity, MapView } from "@/features/application-map/mapContract";

export function entityFixture(id: string, overrides: Partial<MapEntity> = {}): MapEntity {
  return { id, parentId: null, type: "backend", name: id, technology: null, responsibility: null, state: "planned", codeRefs: [], version: 1, removedAt: null, ...overrides };
}

export function connectionFixture(id: string, [sourceId, targetId]: [string, string], overrides: Partial<MapConnection> = {}): MapConnection {
  return { id, sourceId, targetId, type: "calls", direction: "forward", protocol: null, evidence: null, version: 1, removedAt: null, ...overrides };
}

export function mapFixture(overrides: Partial<MapView> = {}): MapView {
  const entities = overrides.entities ?? [];
  const positions = entities.map((entity, index) => ({ entityId: entity.id, x: index * 320, y: 0 }));
  return { changed: true, revision: 1, layout: 0, connections: [], positions, readOnlyReason: null, ...overrides, entities };
}

export function shopMap(overrides: Partial<MapView> = {}) {
  const entities = [
    entityFixture("frontend", { name: "Frontend", type: "frontend" }),
    entityFixture("backend", { name: "Backend" }),
    entityFixture("orders", { name: "Serviço de pedidos", parentId: "backend" }),
  ];
  return mapFixture({ entities, connections: [connectionFixture("c1", ["frontend", "orders"])], ...overrides });
}
