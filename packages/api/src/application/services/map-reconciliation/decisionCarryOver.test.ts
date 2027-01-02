import { describe, expect, it } from "vitest";
import { keepsDecision } from "./decisionCarryOver";
import type { Operation } from "../../application-map/mapOperations";
import type { MapSnapshot } from "../../application-map/mapTypes";

const snapshot: MapSnapshot = { revision: 1, layout: 1, entities: [{ id: "entity-1", parentId: null, type: "backend", name: "API", technology: "Node", responsibility: null, state: "identified", codeRefs: [], version: 1, removedAt: null }], connections: [], positions: [] };
const references = [{ alias: "t1", kind: "entity" as const, id: "entity-1", version: 1 }, { alias: "api", kind: "entity" as const, id: "entity-1", version: 1 }];
const changed = { op: "update_entity" as const, target: "t1", set: { technology: "Rust" }, clear: [] };

describe("keepsDecision", () => {
  it("keeps accepted decisions only when the new proposal leaves the map unchanged", () => {
    expect(keepsDecision({ previous: { decision: "accepted", operations: changed ? [changed] : [] }, next: [{ op: "update_entity", target: "api", set: { technology: "Node" }, clear: [] }], references, snapshot })).toBe(true);
    expect(keepsDecision({ previous: { decision: "unchanged", operations: [] }, next: [changed], references, snapshot })).toBe(false);
  });
  it("keeps rejected proposals with equal values despite alias changes and order", () => {
    const next = { ...changed, target: "api" };
    expect(keepsDecision({ previous: { decision: "rejected", operations: [changed] }, next: [next], references, snapshot })).toBe(true);
  });
  it("reopens rejected decisions when a proposed value changes", () => {
    expect(keepsDecision({ previous: { decision: "rejected", operations: [changed] }, next: [{ ...changed, set: { technology: "Go" } }], references, snapshot })).toBe(false);
  });
});

describe("keepsDecision for new items", () => {
  const ends = [...references, { alias: "db", kind: "entity" as const, id: "entity-2", version: 1 }, { alias: "queue", kind: "entity" as const, id: "entity-3", version: 1 }];
  const map: MapSnapshot = { ...snapshot, entities: [snapshot.entities[0]!, { ...snapshot.entities[0]!, id: "entity-2", name: "DB" }, { ...snapshot.entities[0]!, id: "entity-3", name: "Fila" }] };
  const link = (ref: string, target: string, { type = "calls", source = "t1" }: { type?: "calls" | "reads"; source?: string } = {}): Operation => ({ op: "create_connection", ref, source, target, fields: { type, direction: "forward", protocol: null, evidence: null } });
  const added = (ref: string, name: string): Operation => ({ op: "create_entity", ref, parent: null, fields: { type: "worker", name, technology: null, responsibility: null, state: null, codeRefs: [] } });
  const rejected = (operations: Operation[], next: Operation[]) => keepsDecision({ previous: { decision: "rejected", operations }, next, references: ends, snapshot: map });
  it("ignores the name the agent invents for a new connection", () => {
    expect(rejected([link("n1", "db")], [link("n2", "db")])).toBe(true);
    expect(rejected([link("n1", "db"), link("n2", "queue")], [link("db", "queue"), link("", "db", { source: "api" })])).toBe(true);
  });
  it("reopens when the new connection changes destination, type, origin or count", () => {
    for (const next of [[link("n1", "queue")], [link("n1", "db", { type: "reads" })], [link("n1", "db", { source: "queue" })], [link("n1", "db"), link("n2", "db")], []]) expect(rejected([link("n1", "db")], next)).toBe(false);
  });
  it("keeps the references between operations of the same proposal", () => {
    const previous = [added("n1", "Cupons"), added("n2", "Envio"), link("c1", "n1")];
    expect(rejected(previous, [added("b", "Envio"), added("a", "Cupons"), link("c9", "a")])).toBe(true);
    expect(rejected(previous, [added("a", "Cupons"), added("b", "Envio"), link("c9", "b")])).toBe(false);
  });
  it("does not keep an accepted or unchanged decision when the new proposal removes an item", () => {
    for (const decision of ["accepted", "unchanged"] as const) expect(keepsDecision({ previous: { decision, operations: [] }, next: [{ op: "remove", target: "t1" }], references, snapshot })).toBe(false);
  });
});
