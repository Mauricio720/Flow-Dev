import { describe, expect, it } from "vitest";
import { restorableItems } from "./restorableItems";
import { planMapChanges } from "./planMapChanges";
import type { MapEntity, MapSnapshot } from "./mapTypes";

const entity = (id: string, removedAt: string | null = null): MapEntity => ({ id, parentId: null, type: "backend", name: id, technology: null, responsibility: null, state: "planned", codeRefs: [], version: 1, removedAt });
const snapshot = (entities: MapEntity[], connections: MapSnapshot["connections"]): MapSnapshot => ({ revision: 0, layout: 0, entities, connections, positions: [] });
const connection = (id: string, [sourceId, targetId]: [string, string] = ["a", "b"], removedAt: string | null = null) => ({ id, sourceId, targetId, type: "calls" as const, direction: "forward" as const, protocol: null, evidence: null, version: 1, removedAt });

describe("application map active limits", () => {
  it("V-01g accepts the 300th entity and rejects the 301st; removed entities do not count", () => {
    const entities = Array.from({ length: 299 }, (_, index) => entity(`e${index}`));
    const operations = ["new300", "new301"].map((name) => ({ op: "create_entity" as const, ref: name, parent: null, fields: { type: "backend" as const, name, technology: null, responsibility: null, state: null, codeRefs: [] } }));
    const result = planMapChanges({ snapshot: snapshot([...entities, entity("removed", "2026-01-01")], []), references: [], operations });
    expect(result.changes).toHaveLength(1);
    expect(result.refused).toEqual([{ label: "new301", reason: "O mapa atingiu o limite de 300 entidades ativas." }]);
  });

  it("V-01g accepts the 600th connection and rejects the 601st; removed connections do not count", () => {
    const entities = [entity("a"), entity("b")];
    const edges = Array.from({ length: 599 }, (_, index) => connection(`c${index}`));
    edges.push(connection("removed", ["a", "b"], "2026-01-01"));
    const operations = ["edge600", "edge601"].map((ref) => ({ op: "create_connection" as const, ref, source: "a", target: "b", fields: { type: "calls" as const, direction: "forward" as const, protocol: null, evidence: null } }));
    const result = planMapChanges({ snapshot: snapshot(entities, edges), references: entities.map((item) => ({ alias: item.id, kind: "entity" as const, id: item.id, version: 1 })), operations });
    expect(result.changes).toHaveLength(1);
    expect(result.refused).toEqual([{ label: "a → b", reason: "O mapa atingiu o limite de 600 conexões ativas." }]);
  });
  it("V-01g refuses restoration beyond the active entity and connection limits", () => {
    const entities = Array.from({ length: 300 }, (_, index) => entity(`e${index}`));
    const edges = Array.from({ length: 600 }, (_, index) => connection(`c${index}`, ["e0", "e1"]));
    const removedEntity = entity("removed", "2026-01-01");
    const removedEdge = connection("removed-edge", ["e0", "e1"], "2026-01-02");
    const references = [removedEntity, removedEdge].map((item, index) => ({ alias: `r${index}`, kind: index ? "connection" as const : "entity" as const, id: item.id, version: 1 }));
    const result = planMapChanges({ snapshot: snapshot([...entities, removedEntity], [...edges, removedEdge]), references, operations: [{ op: "restore", target: "r0" }, { op: "restore", target: "r1" }] });
    expect(result.changes).toEqual([]);
    expect(result.refused.map((item) => item.label)).toEqual(["removed", "e0 → e1"]);
  });

  it("V-01g admits the last available restoration and refuses the next", () => {
    const entities = Array.from({ length: 299 }, (_, index) => entity(`e${index}`));
    const edges = Array.from({ length: 599 }, (_, index) => connection(`c${index}`, ["e0", "e1"]));
    const map = snapshot([...entities, entity("first", "old"), entity("second", "old")], [...edges, connection("edge-first", ["e0", "e1"], "old"), connection("edge-second", ["e0", "e1"], "old")]);
    const result = restorableItems(map, ["first", "second", "edge-first", "edge-second"]);
    expect(result.restored).toEqual(["first", "edge-first"]);
    expect(result.refused.map((item) => item.label)).toEqual(["second", "e0 → e1"]);
  });

});
