import "./planRemovedNamesCases";
import { describe, expect, it } from "vitest";
import { planMapChanges } from "./planMapChanges";
import type { MapEntity, MapSnapshot } from "./mapTypes";

const empty: MapSnapshot = { revision: 0, layout: 0, entities: [], connections: [], positions: [] };
const entity = (id: string, parentId: string | null = null): MapEntity => ({ id, parentId, type: "backend", name: id, technology: null, responsibility: null, state: "planned", codeRefs: [], version: 1, removedAt: null });
const plan = (snapshot: MapSnapshot, operations: Parameters<typeof planMapChanges>[0]["operations"]) => planMapChanges({ snapshot, references: snapshot.entities.map((item) => ({ alias: item.id, kind: "entity", id: item.id, version: item.version })), operations });

describe("planMapChanges", () => {
  it("V-01a accepts all create, update, remove and restore operation kinds", () => {
    const initial = { ...empty, entities: [entity("a"), entity("b")] };
    const result = plan(initial, [
      { op: "create_entity", ref: "new", parent: "a", fields: { type: "worker", name: "Worker", technology: null, responsibility: null, state: null, codeRefs: [] } },
      { op: "create_connection", ref: "edge", source: "a", target: "b", fields: { type: "calls", direction: "forward", protocol: null, evidence: null } },
      { op: "update_entity", target: "a", set: { name: "API" }, clear: [] },
      { op: "update_connection", target: "edge", set: { evidence: "HTTP" }, clear: [] },
      { op: "remove", target: "b" }, { op: "restore", target: "b" },
    ]);
    expect(result.changes.map((change) => [change.kind, change.action])).toEqual([["entity", "created"], ["connection", "created"], ["entity", "updated"], ["connection", "updated"]]);
    expect(result.changes[0]?.after).toMatchObject({ parentId: "a", state: "planned", name: "Worker" });
    expect(result.removalTargets).toEqual(["b"]);
    expect(result.restoreTargets).toEqual(["b"]);
  });

  it("V-01j keeps a null parent, clears it explicitly, and still moves to an alias", () => {
    const snapshot = { ...empty, entities: [entity("parent"), entity("child", "parent"), entity("other")] };
    const keep = plan(snapshot, [{ op: "update_entity", target: "child", set: { name: "Nova", parentId: null }, clear: [] }]);
    expect(keep.changes[0]?.after).toMatchObject({ name: "Nova", parentId: "parent" });
    const clear = plan(snapshot, [{ op: "update_entity", target: "child", set: { parentId: null }, clear: ["parentId"] }]);
    expect(clear.changes[0]?.after).toMatchObject({ parentId: null });
    const move = plan(snapshot, [{ op: "update_entity", target: "child", set: { parentId: "other" }, clear: [] }]);
    expect(move.changes[0]?.after).toMatchObject({ parentId: "other" });
  });

  it("V-01e refuses putting an entity in itself or a descendant", () => {
    const snapshot = { ...empty, entities: [entity("a"), entity("b", "a")] };
    const result = planMapChanges({ snapshot, references: [{ alias: "e1", kind: "entity", id: "a", version: 1 }, { alias: "e2", kind: "entity", id: "b", version: 1 }], operations: [
      { op: "update_entity", target: "e1", set: { parentId: "e1" }, clear: [] },
      { op: "update_entity", target: "e1", set: { parentId: "e2" }, clear: [] },
    ] });
    expect(result.refused.map((item) => item.reason)).toEqual(["A mudança criaria um ciclo na hierarquia.", "A mudança criaria um ciclo na hierarquia."]);
  });

  it("V-01f sees earlier parent changes when checking a later cycle", () => {
    const snapshot = { ...empty, entities: [entity("a"), entity("b")] };
    const result = planMapChanges({ snapshot, references: [{ alias: "e1", kind: "entity", id: "a", version: 1 }, { alias: "e2", kind: "entity", id: "b", version: 1 }], operations: [
      { op: "update_entity", target: "e1", set: { parentId: "e2" }, clear: [] },
      { op: "update_entity", target: "e2", set: { parentId: "e1" }, clear: [] },
    ] });
    expect(result.changes).toHaveLength(1);
    expect(result.refused).toEqual([{ label: "b", reason: "A mudança criaria um ciclo na hierarquia." }]);
  });

  it("V-01h refuses an invalid entity and a dependent connection with its alias", () => {
    const result = plan({ ...empty, entities: [entity("existing")] }, [
      { op: "create_entity", ref: "bad", parent: "missing", fields: { type: "backend", name: "Pagamentos", technology: null, responsibility: null, state: null, codeRefs: [] } },
      { op: "create_connection", ref: "edge", source: "existing", target: "bad", fields: { type: "calls", direction: "forward", protocol: null, evidence: null } },
    ]);
    expect(result.changes).toEqual([]);
    expect(result.refused[1]).toEqual({ label: "existing → Pagamentos", reason: "A conexão depende de referência recusada ou desconhecida: Pagamentos." });
  });

  it("V-01i refuses only the operation with an unknown alias", () => {
    const result = plan({ ...empty, entities: [entity("a")] }, [
      { op: "update_entity", target: "missing", set: { name: "No" }, clear: [] },
      { op: "create_entity", ref: "new", parent: null, fields: { type: "backend", name: "New", technology: null, responsibility: null, state: null, codeRefs: [] } },
      { op: "update_entity", target: "a", set: { name: "API" }, clear: [] },
    ]);
    expect(result.changes).toHaveLength(2);
    expect(result.refused).toEqual([{ label: "missing", reason: "A entidade não foi encontrada ou está removida." }]);
  });

  it("V-01d rejects self-connections and accepts another edge between the same endpoints", () => {
    const initial = { ...empty, entities: [entity("a"), entity("b")], connections: [{ id: "existing", sourceId: "a", targetId: "b", type: "calls" as const, direction: "forward" as const, protocol: null, evidence: null, version: 1, removedAt: null }] };
    const result = plan(initial, [
      { op: "create_connection", ref: "self", source: "a", target: "a", fields: { type: "calls", direction: "forward", protocol: null, evidence: null } },
      { op: "create_connection", ref: "second", source: "a", target: "b", fields: { type: "calls", direction: "forward", protocol: null, evidence: null } },
    ]);
    expect(result.changes.map((change) => change.ref)).toEqual(["second"]);
    expect(result.refused).toEqual([{ label: "a → a", reason: "Uma conexão precisa ligar entidades diferentes." }]);
  });
});
