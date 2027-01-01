import { describe, expect, it } from "vitest";
import { parseIssueAuthorOutput } from "./issueAuthorOutputSchema";
import { resolveSuggestedTargets } from "../../application/services/map-links/suggestedTargets";
import { parseMapTargets } from "../../application/services/map-links/mapTargetSchema";
import type { MapSnapshot } from "../../application/application-map/mapTypes";

const entities: MapSnapshot["entities"] = Array.from({ length: 25 }, (_, i) => ({ id: `item-${i + 1}`, parentId: null, type: "backend", name: `Item ${i + 1}`, technology: null, responsibility: null, state: "identified", codeRefs: [], version: 1, removedAt: null }));
const snapshot: MapSnapshot = { revision: 9, layout: 0, entities, connections: [], positions: [] };
const references = entities.map((entity, i) => ({ alias: `e${i + 1}`, kind: "entity" as const, id: entity.id, version: 1 }));
const suggestion = (alias: string, operation = "change") => ({ kind: "entity", alias, operation, intent: "Atualizar" });
const base = { title: "Título", context: "Contexto", objective: "Objetivo", constraints: [], relevantContext: [], productConsiderations: [], references: [] };

function resolve(raw: ReturnType<typeof suggestion>[], origin: { kind: "entity"; itemId: string; operation: "change"; baseRevision: number } | null = null) {
  const parsed = parseIssueAuthorOutput({ status: "draft_ready", question: null, draft: { ...base, mapTargets: raw, newMapEntities: [] } });
  if (parsed?.status !== "draft_ready") throw new Error("invalid output");
  return resolveSuggestedTargets({ snapshot, references, suggestions: parsed.draft.mapTargets, origin, title: parsed.draft.title, firstDraft: true });
}

describe("AI target resolution after parsing", () => {
  it("discards five unknown aliases before retaining twenty valid items", () => {
    const raw = [...Array.from({ length: 5 }, (_, i) => suggestion(`x${i + 1}`)), ...references.slice(0, 20).map((ref) => suggestion(ref.alias))];
    const result = resolve(raw);
    expect(result.targets.map((target) => target.kind === "new_entity" ? null : target.itemId)).toEqual(entities.slice(0, 20).map((entity) => entity.id));
    expect(result.dropped).toBe(5);
  });

  it("preserves remove for the origin suggested in position 21", () => {
    const raw = [...references.slice(0, 20).map((ref) => suggestion(ref.alias)), suggestion("e21", "remove")];
    const result = resolve(raw, { kind: "entity", itemId: "item-21", operation: "change", baseRevision: 3 });
    expect(result.targets).toHaveLength(20);
    expect(result.targets[19]).toMatchObject({ itemId: "item-21", operation: "remove", baseRevision: 3 });
    expect(result.dropped).toBe(1);
  });

  it("counts five excess suggestions and leaves the saved-draft limit intact", () => {
    const raw = references.map((ref) => suggestion(ref.alias));
    const result = resolve(raw);
    expect(result.targets.map((target) => target.kind === "new_entity" ? null : target.itemId)).toEqual(entities.slice(0, 20).map((entity) => entity.id));
    expect(result.dropped).toBe(5);
    expect(() => parseMapTargets([...result.targets, result.targets[0]])).toThrowError(expect.objectContaining({ reason: "input_limit" }));
    expect(resolve([])).toMatchObject({ targets: [], dropped: 0 });
  });

  it("deduplicates before applying the limit", () => {
    const raw = [suggestion("e1"), suggestion("e1"), ...references.slice(1, 20).map((ref) => suggestion(ref.alias))];
    expect(resolve(raw).targets.map((target) => target.kind === "new_entity" ? null : target.itemId)).toEqual(entities.slice(0, 20).map((entity) => entity.id));
  });

  it("keeps exactly twenty valid suggestions without counting any as dropped", () => {
    const result = resolve(references.slice(0, 20).map((ref) => suggestion(ref.alias)));
    expect(result.targets).toHaveLength(20);
    expect(result.dropped).toBe(0);
  });

  it("cuts a long intent to 500 characters before resolving the target", () => {
    const result = resolve([{ ...suggestion("e1"), intent: "x".repeat(501) }]);
    expect(result.targets[0]).toMatchObject({ itemId: "item-1", intent: "x".repeat(500) });
  });

  it("uses the draft title when a suggested intent is only spaces", () => {
    const result = resolve([{ ...suggestion("e1"), intent: "   " }]);
    expect(result.targets[0]).toMatchObject({ itemId: "item-1", intent: "Título" });
  });
});
