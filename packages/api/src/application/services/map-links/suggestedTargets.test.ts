import { describe, expect, it } from "vitest";
import { resolveSuggestedTargets } from "./suggestedTargets";
import type { MapSnapshot } from "../../application-map/mapTypes";
import type { ReadReference } from "../../application-map/mapReferences";
import type { LinkedTarget } from "./mapTargetContracts";

const entities: MapSnapshot["entities"] = [{ id: "id-api", parentId: null, type: "backend", name: "API", technology: null, responsibility: null, state: "identified", codeRefs: [], version: 3, removedAt: null }, { id: "id-gone", parentId: null, type: "worker", name: "Gone", technology: null, responsibility: null, state: "planned", codeRefs: [], version: 2, removedAt: "2026-12-01" }];
const snapshot: MapSnapshot = { revision: 8, layout: 0, entities, connections: [], positions: [] };
const references: ReadReference[] = [{ alias: "e1", kind: "entity", id: "id-api", version: 3 }, { alias: "e2", kind: "entity", id: "id-gone", version: 2 }];
const linked = (alias: string, intent = "Atualizar"): LinkedTarget => ({ kind: "entity", itemId: alias, operation: "change", intent, baseRevision: 0, name: "Falso", type: "fake" });

describe("suggested map targets", () => {
  it("resolves a known alias to current map values", () => {
    const result = resolveSuggestedTargets({ snapshot, references, suggestions: [linked("e1")], origin: null, title: "Título", firstDraft: true });
    expect(result.targets[0]).toMatchObject({ itemId: "id-api", name: "API", type: "backend", baseRevision: 8 });
  });

  it("discards unknown aliases and removed items while retaining valid suggestions", () => {
    const result = resolveSuggestedTargets({ snapshot, references, suggestions: [linked("e9"), linked("e2"), linked("e1")], origin: null, title: "Título", firstDraft: true });
    expect(result.targets.map((target) => target.kind === "new_entity" ? target.name : target.itemId)).toEqual(["id-api"]);
    expect(result.dropped).toBe(2);
  });

  it("caps intent and target count and removes duplicate items", () => {
    const manyEntities = Array.from({ length: 25 }, (_, index) => ({ ...entities[0]!, id: `item-${index}`, name: `Item ${index}` }));
    const manyReferences = manyEntities.map((entity, index) => ({ alias: `e${index + 1}`, kind: "entity" as const, id: entity.id, version: 1 }));
    const manySnapshot = { ...snapshot, entities: manyEntities };
    const many = manyReferences.map((reference) => ({ ...linked(reference.alias, "x".repeat(600)) }));
    const result = resolveSuggestedTargets({ snapshot: manySnapshot, references: manyReferences, suggestions: [...many, many[0]!], origin: null, title: "Título", firstDraft: true });
    expect(result.targets).toHaveLength(20);
    expect(result.targets.map((target) => target.kind === "new_entity" ? "" : target.itemId)).toEqual(manyEntities.slice(0, 20).map((entity) => entity.id));
    expect(result.dropped).toBe(5);
    expect((result.targets[0] as LinkedTarget).intent).toHaveLength(500);
  });

  it("reserves the last place for a missing origin", () => {
    const items = Array.from({ length: 21 }, (_, i) => ({ ...entities[0]!, id: `item-${i}` }));
    const refs = items.map((item, i) => ({ alias: `e${i + 1}`, kind: "entity" as const, id: item.id, version: 1 }));
    const result = resolveSuggestedTargets({ snapshot: { ...snapshot, entities: items }, references: refs, suggestions: refs.slice(0, 20).map((ref) => linked(ref.alias)), origin: { kind: "entity", itemId: "item-20", operation: "change", baseRevision: 3 }, title: "Título", firstDraft: true });
    expect(result.targets.map((target) => target.kind === "new_entity" ? "" : target.itemId)).toEqual([...items.slice(0, 19).map((item) => item.id), "item-20"]);
  });

  it("preserves saved metadata and unchanged proposal identifiers during refinement", () => {
    const previous = { ...linked("id-api"), name: "Nome antigo", type: "worker", baseRevision: 3 };
    const proposal = { kind: "new_entity" as const, proposalId: crypto.randomUUID(), intent: "Criar", name: "Fila", type: "queue" as const, parentId: null, technology: null, responsibility: null };
    const result = resolveSuggestedTargets({ snapshot: { ...snapshot, revision: 9 }, references, suggestions: [linked("e1"), { ...proposal, proposalId: crypto.randomUUID() }], currentTargets: [previous, proposal], origin: null, title: "Título", firstDraft: false });
    expect(result.targets).toEqual([previous, proposal]);
    const second = { ...proposal, proposalId: crypto.randomUUID() };
    const duplicates = resolveSuggestedTargets({ snapshot, references, suggestions: [{ ...proposal, proposalId: crypto.randomUUID() }, { ...proposal, proposalId: crypto.randomUUID() }], currentTargets: [proposal, second], origin: null, title: "Título", firstDraft: false });
    expect(duplicates.targets).toEqual([proposal, second]);
  });

  it("normalizes blank and long intentions for links and proposals", () => {
    const proposal = { kind: "new_entity" as const, proposalId: "p1", intent: "x".repeat(501), name: "Fila", type: "queue" as const, parentId: null, technology: null, responsibility: null };
    const result = resolveSuggestedTargets({ snapshot, references, suggestions: [linked("e1", "  "), proposal], origin: null, title: "Título", firstDraft: true });
    expect(result.targets[0]?.intent).toBe("Título");
    expect(result.targets[1]?.intent).toBe("x".repeat(500));
  });

  it("resolves proposal parents and drops proposals with unknown parents", () => {
    const proposal = { kind: "new_entity" as const, proposalId: "p1", intent: "Criar", name: "Fila", type: "queue" as const, parentId: "e1", technology: null, responsibility: null };
    const result = resolveSuggestedTargets({ snapshot, references, suggestions: [proposal, { ...proposal, proposalId: "p2", parentId: "unknown" }], origin: null, title: "Título", firstDraft: true });
    expect(result.targets).toEqual([{ ...proposal, parentId: "id-api" }]);
    expect(result.dropped).toBe(1);
  });

  it("includes the missing origin in the first draft and preserves remove when already suggested", () => {
    const origin = { kind: "entity" as const, itemId: "id-api", operation: "change" as const, baseRevision: 4 };
    const included = resolveSuggestedTargets({ snapshot, references, suggestions: [], origin, title: "Título", firstDraft: true });
    expect(included.targets).toMatchObject([{ itemId: "id-api", intent: "Título", operation: "change", baseRevision: 4 }]);
    const removeTarget: LinkedTarget = { ...linked("e1"), kind: "entity", operation: "remove" };
    const removal = resolveSuggestedTargets({ snapshot, references, suggestions: [removeTarget], origin, title: "Título", firstDraft: true });
    expect(removal.targets).toHaveLength(1);
    expect(removal.targets[0]).toMatchObject({ itemId: "id-api", operation: "remove" });
  });

  it("does not re-add the origin during a refinement", () => {
    const result = resolveSuggestedTargets({ snapshot, references, suggestions: [], origin: { kind: "entity", itemId: "id-api", operation: "change", baseRevision: 4 }, title: "Título", firstDraft: false });
    expect(result.targets).toEqual([]);
  });

  it("does not include a removed origin", () => {
    const result = resolveSuggestedTargets({ snapshot, references, suggestions: [linked("e1")], origin: { kind: "entity", itemId: "id-gone", operation: "create", baseRevision: 5 }, title: "Título", firstDraft: true });
    expect(result.targets).toHaveLength(1);
  });
});
