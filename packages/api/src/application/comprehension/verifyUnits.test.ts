import { describe, expect, it } from "vitest";
import type { Unit } from "./experienceContent";
import { verifyUnits } from "./verifyUnits";

const file = { path: "guide.md", text: "First rule.\nA second   line here. First rule." };
const makeUnit = (id: string, excerpt: string, basis: Unit["basis"] = "explicit"): Unit => ({ id, role: "rule", statement: id, kind: "rule", force: null, conditions: [], exceptions: [], basis, evidence: excerpt ? [{ path: "guide.md", excerpt }] : [] });

describe("verifyUnits", () => {
  it("accepts spacing differences, uses the first occurrence, and rejects exact text changes", () => {
    const result = verifyUnits([makeUnit("a", "A second line\nhere."), makeUnit("b", "First rule."), ...Array.from({ length: 8 }, (_, index) => makeUnit(`ok${index}`, "First rule.")), makeUnit("c", "first rule.")], [file]);
    expect(result.kind).toBe("accepted");
    if (result.kind === "accepted") expect(result.locations.b?.[0]).toEqual({ path: "guide.md", start: 0, end: 11 });
  });

  it("counts only evidence requiring units and fails above twenty percent", () => {
    const exactly = [...Array.from({ length: 16 }, (_, index) => makeUnit(`ok${index}`, "First rule.")), ...Array.from({ length: 4 }, (_, index) => makeUnit(`bad${index}`, "Missing."))];
    expect(verifyUnits(exactly, [file]).kind).toBe("accepted");
    const over = [...exactly, makeUnit("bad4", "Missing.")];
    expect(verifyUnits(over, [file])).toEqual({ kind: "low_fidelity", requiredUnits: 21, discardedUnits: 5 });
  });

  it("reports two discarded units while retaining the other eighteen", () => {
    const units = [...Array.from({ length: 18 }, (_, index) => makeUnit(`ok${index}`, "First rule.")), makeUnit("bad1", "Missing one."), makeUnit("bad2", "Missing two.")];
    const result = verifyUnits(units, [file]);
    expect(result.kind).toBe("accepted");
    if (result.kind === "accepted") {
      expect(result.units).toHaveLength(18);
      expect(result.discardedUnits).toBe(2);
    }
  });

  it("drops unsupported evidence and keeps hypothetical or undefined claims without evidence", () => {
    const result = verifyUnits([makeUnit("missing", "First rule.\nMissing."), ...Array.from({ length: 10 }, (_, index) => makeUnit(`ok${index}`, "First rule.")), makeUnit("inference", "", "inference"), makeUnit("hyp", "", "hypothetical"), makeUnit("undef", "", "undefined")], [file]);
    expect(result.kind).toBe("accepted");
    if (result.kind === "accepted") {
      expect(result.units.map((unit) => unit.id)).toEqual(["ok0", "ok1", "ok2", "ok3", "ok4", "ok5", "ok6", "ok7", "ok8", "ok9", "hyp", "undef"]);
      expect(result.discardedUnits).toBe(2);
    }
  });
});
