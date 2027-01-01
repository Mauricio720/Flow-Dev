import { describe, expect, it } from "vitest";
import { issueMapIndex } from "./issueMapIndex";
import type { MapSnapshot } from "../../application/application-map/mapTypes";

const entity = (id: string, name: string, responsibility: string | null = null, removedAt: string | null = null) => ({ id, parentId: null, type: "backend" as const, name, technology: null, responsibility, state: "identified" as const, codeRefs: [], version: 1, removedAt });
const snapshot = (entities: MapSnapshot["entities"], connections: MapSnapshot["connections"] = []): MapSnapshot => ({ revision: 5, layout: 2, entities, connections, positions: [] });
const connection = (id: string, sourceId: string, targetId: string, removedAt: string | null = null) => ({ id, sourceId, targetId, type: "calls" as const, direction: "forward" as const, protocol: null, evidence: null, version: 1, removedAt });

describe("issue author map index", () => {
  it("uses aliases and omits removed items and all UUIDs", () => {
    const index = issueMapIndex(snapshot([entity("uuid-api", "API"), entity("uuid-db", "Banco"), entity("uuid-old", "Antigo", null, "2026-12-01")], [connection("uuid-edge", "uuid-api", "uuid-db"), connection("uuid-removed", "uuid-api", "uuid-db", "2026-12-01")]));
    expect(index.entries).toEqual([{ alias: "e1", kind: "entity", name: "API", type: "backend", technology: null, parent: null, responsibility: null }, { alias: "e2", kind: "entity", name: "Banco", type: "backend", technology: null, parent: null, responsibility: null }, { alias: "c1", kind: "connection", name: "API → Banco", type: "calls", source: "e1", target: "e2" }]);
    expect(JSON.stringify(index.entries)).not.toContain("uuid-");
  });

  it("truncates responsibilities to 200 characters", () => {
    const index = issueMapIndex(snapshot([entity("api", "API", "x".repeat(500))]));
    expect(index.entries[0]?.responsibility).toHaveLength(200);
  });

  it("drops responsibilities first, then connections, to stay within 100,000 bytes", () => {
    const entities = Array.from({ length: 300 }, (_, index) => entity(`e-${index}`, `Entity ${index}`, "r".repeat(200)));
    const connections = Array.from({ length: 600 }, (_, index) => connection(`c-${index}`, `e-${index % 300}`, `e-${(index + 1) % 300}`));
    const index = issueMapIndex(snapshot(entities, connections));
    expect(index.bytes).toBeLessThanOrEqual(100_000);
    expect(index.entries.some((entry) => entry.kind === "connection")).toBe(false);
    expect(index.entries.every((entry) => entry.kind === "entity" && entry.responsibility === null)).toBe(true);
  });
});
