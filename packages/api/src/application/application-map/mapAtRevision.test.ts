import { describe, expect, it } from "vitest";
import type { MapEntity, MapSnapshot } from "./mapTypes";
import { mapAtRevision, type MapRevisionState } from "./mapAtRevision";

const entity = (name: string, version: number, removedAt: string | null = null): MapEntity => ({ id: "api", parentId: null, type: "backend", name, technology: null, responsibility: null, state: "identified", codeRefs: [], version, removedAt });
const snapshot: MapSnapshot = { revision: 11, layout: 1, entities: [entity("Renamed API", 3)], connections: [], positions: [] };
const revision = (number: number, before: MapEntity | null, after: MapEntity | null): MapRevisionState => ({ number, itemKind: "entity", itemId: "api", before, after });

describe("mapAtRevision", () => {
  it("uses the before state of the first revision after the requested revision", () => {
    const result = mapAtRevision({ snapshot, revision: 8, revisions: [revision(11, entity("API at 9", 2), entity("Renamed API", 3)), revision(9, entity("API", 1), entity("API at 9", 2))] });
    expect(result.entities.get("api")?.name).toBe("API");
    expect(result.changedIds).toEqual(new Set(["api"]));
  });

  it("uses an item's first recorded state when it was created later", () => {
    const result = mapAtRevision({ snapshot, revision: 8, revisions: [revision(10, null, entity("New API", 1))] });
    expect(result.entities.get("api")?.name).toBe("New API");
    expect(result.changedIds.has("api")).toBe(true);
  });

  it("restores the state before a later removal", () => {
    const result = mapAtRevision({ snapshot: { ...snapshot, entities: [entity("API removed", 2, "2027-01-01T00:00:00.000Z")] }, revision: 8, revisions: [revision(9, entity("API", 1), entity("API", 2, "2027-01-01T00:00:00.000Z"))] });
    expect(result.entities.get("api")).toEqual(entity("API", 1));
    expect(result.changedIds.has("api")).toBe(true);
  });

  it("uses the state at the requested revision when an item was removed and restored later", () => {
    const restored = entity("API", 3);
    const result = mapAtRevision({ snapshot: { ...snapshot, entities: [restored] }, revision: 8, revisions: [revision(10, entity("API", 2, "2027-01-01T00:00:00.000Z"), restored), revision(9, entity("API", 1), entity("API", 2, "2027-01-01T00:00:00.000Z"))] });
    expect(result.entities.get("api")).toEqual(entity("API", 1));
    expect(result.changedIds.has("api")).toBe(true);
  });

  it("keeps current state and does not mark items without later revisions", () => {
    const result = mapAtRevision({ snapshot, revision: 8, revisions: [revision(8, entity("API", 1), entity("API", 1))] });
    expect(result.entities.get("api")).toEqual(entity("Renamed API", 3));
    expect(result.changedIds.size).toBe(0);
  });
});
