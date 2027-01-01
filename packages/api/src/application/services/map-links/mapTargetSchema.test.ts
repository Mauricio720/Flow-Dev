import { describe, expect, it } from "vitest";
import { authoredFields, changedDraftPaths } from "../tasks/draftMerge";
import { parseMapTargets } from "./mapTargetSchema";

const target = (itemId: string, intent = "Atualizar o item") => ({ kind: "entity" as const, itemId, operation: "change" as const, intent, baseRevision: 4, name: "API", type: "backend" });
const uuid = (number: number) => `00000000-0000-4000-8000-${String(number).padStart(12, "0")}`;

describe("map target draft schema", () => {
  it("accepts 20 targets and reports input_limit at mapTargets for 21", () => {
    expect(parseMapTargets(Array.from({ length: 20 }, (_, index) => target(uuid(index + 1))))).toHaveLength(20);
    expect(() => parseMapTargets(Array.from({ length: 21 }, (_, index) => target(uuid(index + 1))))).toThrowError(expect.objectContaining({ reason: "input_limit", fieldErrors: { mapTargets: "input_limit" } }));
  });

  it("accepts 500 intent characters and rejects 501 or blank intent", () => {
    expect(parseMapTargets([target(uuid(1), "x".repeat(500))])[0]?.intent).toHaveLength(500);
    expect(() => parseMapTargets([target(uuid(1), "x".repeat(501))])).toThrow();
    expect(() => parseMapTargets([target(uuid(1), " ")])).toThrow();
  });

  it("rejects a repeated item and marks mapTargets as the changed path", () => {
    const targets = [target(uuid(1)), target(uuid(2))];
    expect(() => parseMapTargets([targets[0], targets[0]])).toThrowError(expect.objectContaining({ reason: "map_target_invalid" }));
    expect(changedDraftPaths({ ...draft, mapTargets: [] }, { ...draft, mapTargets: targets })).toContain("mapTargets");
    expect(authoredFields({ ...draft, mapTargets: targets })).not.toHaveProperty("mapTargets");
  });
});

const draft = { title: "Corrigir total", context: "Contexto", objective: "Objetivo", constraints: [], relevantContext: [], productConsiderations: [], references: [], mapTargets: [], priorityPoints: null, labels: [] };
