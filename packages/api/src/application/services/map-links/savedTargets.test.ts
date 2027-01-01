import { describe, expect, it } from "vitest";
import { normalizeSavedTargets } from "./savedTargets";
import { TaskError } from "../tasks/taskErrors";
import type { LinkedTarget } from "./mapTargetContracts";
import type { IssueDraft } from "../tasks/taskContracts";
import type { MapSnapshot } from "../../application-map/mapTypes";

const snapshot: MapSnapshot = { revision: 14, layout: 0, entities: [{ id: "e1", parentId: null, type: "backend", name: "Renamed API", technology: null, responsibility: null, state: "identified", codeRefs: [], version: 2, removedAt: null }], connections: [], positions: [] };
const draft = (mapTargets: IssueDraft["mapTargets"]): IssueDraft => ({ title: "Issue", context: "Context", objective: "Objective", constraints: [], relevantContext: [], productConsiderations: [], references: [], priorityPoints: null, labels: [], mapTargets });
const target = (overrides: Partial<LinkedTarget> = {}) => ({ kind: "entity" as const, itemId: "e1", operation: "change" as const, intent: "Atualizar", baseRevision: 3, name: "API antiga", type: "backend", ...overrides });

describe("saved map targets", () => {
  it("fills forged metadata from the current map for a new target", () => {
    const result = normalizeSavedTargets({ snapshot, current: null, next: draft([target({ name: "Falso", type: "queue", baseRevision: 999 })]) });
    expect(result.mapTargets[0]).toMatchObject({ name: "Renamed API", type: "backend", baseRevision: 14 });
  });

  it("uses endpoint names for a newly selected connection", () => {
    const map: MapSnapshot = { ...snapshot, entities: [...snapshot.entities, { ...snapshot.entities[0]!, id: "db", name: "Banco", type: "database" }], connections: [{ id: "edge", sourceId: "e1", targetId: "db", type: "reads", direction: "forward", protocol: null, evidence: null, version: 1, removedAt: null }] };
    const result = normalizeSavedTargets({ snapshot: map, current: null, next: draft([target({ kind: "connection", itemId: "edge" })]) });
    expect(result.mapTargets[0]).toMatchObject({ name: "Renamed API → Banco", type: "reads", baseRevision: 14 });
  });

  it("preserves base revision and name when an existing target is edited", () => {
    const result = normalizeSavedTargets({ snapshot: { ...snapshot, revision: 22 }, current: draft([target()]), next: draft([target({ operation: "remove", intent: "Remover API" })]) });
    expect(result.mapTargets[0]).toMatchObject({ baseRevision: 3, name: "API antiga", operation: "remove", intent: "Remover API" });
  });

  it("rejects a new item from another project or an already removed item", () => {
    expect(() => normalizeSavedTargets({ snapshot, current: null, next: draft([target({ itemId: "foreign" })]) })).toThrowError(new TaskError("map_target_invalid", { mapTargets: "map_target_invalid" }));
    expect(() => normalizeSavedTargets({ snapshot: { ...snapshot, entities: [{ ...snapshot.entities[0]!, removedAt: "2026-12-01" }] }, current: null, next: draft([target()]) })).toThrowError(TaskError);
  });

  it("keeps an existing target even after its map item was removed", () => {
    const removed = { ...snapshot, entities: [{ ...snapshot.entities[0]!, removedAt: "2026-12-01" }] };
    expect(normalizeSavedTargets({ snapshot: removed, current: draft([target()]), next: draft([target()]) }).mapTargets).toEqual([target()]);
  });

  it("rejects proposals that were not present in the current revision", () => {
    const proposal = { kind: "new_entity" as const, proposalId: "proposal-1", intent: "Criar", name: "Fila", type: "queue" as const, parentId: null, technology: null, responsibility: null };
    expect(() => normalizeSavedTargets({ snapshot, current: null, next: draft([proposal]) })).toThrowError(TaskError);
  });
});
