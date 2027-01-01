import { describe, expect, it } from "vitest";
import { originTarget } from "./originTarget";
import type { MapSnapshot } from "../../application-map/mapTypes";

const snapshot: MapSnapshot = { revision: 8, layout: 0, entities: [{ id: "api", parentId: null, type: "backend", name: "API", technology: null, responsibility: null, state: "identified", codeRefs: [], version: 2, removedAt: null }, { id: "db", parentId: null, type: "database", name: "Banco", technology: null, responsibility: null, state: "planned", codeRefs: [], version: 1, removedAt: null }], connections: [{ id: "edge", sourceId: "api", targetId: "db", type: "writes", direction: "forward", protocol: null, evidence: null, version: 1, removedAt: null }, { id: "gone", sourceId: "api", targetId: "db", type: "calls", direction: "forward", protocol: null, evidence: null, version: 1, removedAt: "2026-12-01" }], positions: [] };

describe("conversation origin target", () => {
  it("uses the title as intent and keeps the starting operation and revision", () => {
    expect(originTarget({ snapshot, origin: { kind: "entity", itemId: "api", operation: "change", baseRevision: 5 }, title: "Ajustar API" })).toEqual({ kind: "entity", itemId: "api", operation: "change", intent: "Ajustar API", baseRevision: 5, name: "API", type: "backend" });
  });

  it("formats connection names from endpoint entities and excludes removed origins", () => {
    expect(originTarget({ snapshot, origin: { kind: "connection", itemId: "edge", operation: "change", baseRevision: 8 }, title: "Ajustar gravação" })).toMatchObject({ name: "API → Banco", type: "writes" });
    expect(originTarget({ snapshot, origin: { kind: "connection", itemId: "gone", operation: "change", baseRevision: 8 }, title: "Ajustar" })).toBeNull();
  });
});
