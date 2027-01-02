import { describe, expect, it } from "vitest";
import { proposalChanges } from "./proposalChanges";
import type { MapSnapshot } from "../../application-map/mapTypes";

const snapshot: MapSnapshot = { revision: 1, layout: 1, entities: [{ id: "entity-1", parentId: null, type: "backend", name: "API", technology: "Node", responsibility: null, state: "identified", codeRefs: [], version: 1, removedAt: null }], connections: [], positions: [] };
const references = [{ alias: "t1", kind: "entity" as const, id: "entity-1", version: 1 }];

describe("proposalChanges", () => {
  it("returns before and after for a real change and omits an unchanged field", () => {
    const changes = proposalChanges({ snapshot, references, operations: [{ op: "update_entity", target: "t1", set: { technology: "Rust", name: "API" }, clear: [] }] });
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({ action: "updated", before: { technology: "Node" }, after: { technology: "Rust" } });
  });
});
