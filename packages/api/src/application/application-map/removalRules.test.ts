import { describe, expect, it } from "vitest";
import { planMapChanges } from "./planMapChanges";
import { removalSet } from "./removalSet";
import { restorableItems } from "./restorableItems";
import type { MapEntity, MapSnapshot } from "./mapTypes";

const entity = (id: string, parentId: string | null, removedAt: string | null = null): MapEntity => ({ id, parentId, type: "backend", name: id, technology: null, responsibility: null, state: "planned", codeRefs: [], version: 1, removedAt });
const connection = (id: string, [sourceId, targetId]: [string, string], removedAt: string | null = null) => ({ id, sourceId, targetId, type: "calls" as const, direction: "forward" as const, protocol: null, evidence: null, version: 1, removedAt });
const snapshot = (entities: MapEntity[], connections = [] as MapSnapshot["connections"]): MapSnapshot => ({ revision: 0, layout: 0, entities, connections, positions: [] });

describe("application map removals", () => {
  it("V-01k includes descendants and their connections and hashes IDs and versions in stable order", () => {
    const map = snapshot([entity("backend", null), entity("child-a", "backend"), entity("child-b", "backend"), entity("grandchild", "child-a"), entity("outside", null)], [connection("e1", ["child-a", "outside"]), connection("e2", ["grandchild", "child-b"]), connection("e3", ["outside", "outside"], "2026-01-01")]);
    const first = removalSet(map, ["backend"]);
    const reordered = removalSet(map, ["child-a", "backend", "backend"]);
    expect(first.items.map((item) => item.id)).toEqual(["e1", "e2", "backend", "child-a", "child-b", "grandchild"]);
    expect(reordered.listHash).toBe(first.listHash);
    expect(removalSet({ ...map, entities: map.entities.map((item) => item.id === "child-b" ? { ...item, version: 2 } : item) }, ["backend"]).listHash).not.toBe(first.listHash);
  });

  it("V-01l refuses a child and connection while missing parents or endpoints stay removed", () => {
    const map = snapshot([entity("parent", null, "removed"), entity("child", "parent", "removed"), entity("source", null, "removed"), entity("target", null)], [connection("edge", ["source", "target"], "removed")]);
    expect(restorableItems(map, ["child", "edge"])).toEqual({ restored: [], refused: [
      { label: "child", reason: "Traga parent de volta antes desta entidade." },
      { label: "source → target", reason: "Traga source de volta antes desta conexão." },
    ] });
    expect(restorableItems(map, ["parent", "child", "edge", "source"]).restored).toEqual(expect.arrayContaining(["parent", "child", "edge", "source"]));
  });
  it("V-01l propagates a refused ancestor to descendants and connections", () => {
    const map = snapshot([entity("grandparent", null, "old"), entity("parent", "grandparent", "new"), entity("child", "parent", "new"), entity("outside", null)], [connection("edge", ["child", "outside"], "new")]);
    const result = restorableItems(map, ["parent", "child", "edge"]);
    expect(result.restored).toEqual([]);
    expect(result.refused.map((item) => item.label)).toEqual(["parent", "child", "child → outside"]);
  });

  it("V-01k removes each repeated connection only once while keeping distinct targets", () => {
    const map = snapshot([entity("a", null), entity("b", null)], [connection("one", ["a", "b"]), connection("two", ["a", "b"])]);
    const references = [{ alias: "c1", kind: "connection" as const, id: "one", version: 1 }, { alias: "also-c1", kind: "connection" as const, id: "one", version: 1 }, { alias: "c2", kind: "connection" as const, id: "two", version: 1 }];
    const operations = ["c1", "c1", "also-c1", "c2"].map((target) => ({ op: "remove" as const, target }));
    const result = planMapChanges({ snapshot: map, references, operations });
    expect(result.changes.map(({ id, action }) => [id, action])).toEqual([["one", "removed"], ["two", "removed"]]);
    expect(result.refused).toEqual([]);
    expect(planMapChanges({ snapshot: map, references, operations: [] }).changes).toEqual([]);
  });

  it("V-01k writes nothing and refuses once when an already removed connection is removed twice", () => {
    const map = snapshot([entity("a", null), entity("b", null)], [connection("gone", ["a", "b"], "2026-01-01")]);
    const references = [{ alias: "r1", kind: "connection" as const, id: "gone", version: 1 }];
    const result = planMapChanges({ snapshot: map, references, operations: [{ op: "remove", target: "r1" }, { op: "remove", target: "r1" }] });
    expect(result.changes).toEqual([]);
    expect(result.refused).toEqual([{ label: "a → b", reason: "O item não foi encontrado ou já está removido." }]);
  });
});
