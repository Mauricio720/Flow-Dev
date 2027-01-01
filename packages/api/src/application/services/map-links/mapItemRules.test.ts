import { describe, expect, it } from "vitest";
import { conversationOrigin } from "./conversationOrigin";
import { findMapItem, hasActiveItems, initialOperation } from "./mapItemRules";
import type { MapSnapshot } from "../../application-map/mapTypes";

const entity = { id: "entity-1", parentId: null, type: "backend" as const, name: "Pedidos", technology: null, responsibility: null, state: "identified" as const, codeRefs: [], version: 1, removedAt: null };
const connection = { id: "connection-1", sourceId: entity.id, targetId: "other", type: "calls" as const, direction: "forward" as const, protocol: null, evidence: null, version: 1, removedAt: null };
const snapshot: MapSnapshot = { revision: 12, layout: 3, entities: [entity, { ...entity, id: "planned", state: "planned" }, { ...entity, id: "removed", removedAt: "2026-01-01" }], connections: [connection], positions: [] };

describe("map item rules", () => {
  it("derives the initial operation from item state", () => {
    expect(initialOperation(entity)).toBe("change");
    expect(initialOperation(snapshot.entities[1]!)).toBe("create");
    expect(initialOperation(connection)).toBe("change");
  });

  it("finds only active items and reports whether the map has active entities", () => {
    expect(findMapItem(snapshot, "entity", entity.id)).toBe(entity);
    expect(findMapItem(snapshot, "entity", "removed")).toBeNull();
    expect(findMapItem(snapshot, "connection", connection.id)).toBe(connection);
    expect(hasActiveItems(snapshot)).toBe(true);
    expect(hasActiveItems({ ...snapshot, entities: [] })).toBe(false);
  });

  it("pins a valid origin to the current map revision", () => {
    expect(conversationOrigin(snapshot, { kind: "entity", itemId: entity.id })).toEqual({ kind: "entity", itemId: entity.id, operation: "change", baseRevision: 12 });
    expect(conversationOrigin(snapshot, { kind: "connection", itemId: connection.id })?.operation).toBe("change");
    expect(conversationOrigin(snapshot, { kind: "entity", itemId: "removed" })).toBeNull();
    expect(conversationOrigin(snapshot)).toBeNull();
  });
});
