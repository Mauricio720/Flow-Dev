import { describe, expect, it } from "vitest";
import { mergeConnectionFields, validateConnectionFields, normalizeConnectionFields } from "./connectionRules";
import { mergeEntityFields, validateEntityFields } from "./entityRules";
import { planMapChanges } from "./planMapChanges";

const valid = { type: "backend" as const, name: "API", technology: null, responsibility: null, state: "planned" as const, codeRefs: [] };

describe("application map field rules", () => {
  it("V-01b defaults a missing create state and preserves an explicit identified state", () => {
    const fields = { type: "backend" as const, name: "API", technology: null, responsibility: null, codeRefs: [] };
    const result = planMapChanges({
      snapshot: { revision: 0, layout: 0, entities: [], connections: [], positions: [] },
      references: [],
      operations: [
        { op: "create_entity", ref: "default", parent: null, fields: { ...fields, state: null } },
        { op: "create_entity", ref: "identified", parent: null, fields: { ...fields, state: "identified" } },
      ],
    });
    expect(result.refused).toEqual([]);
    expect(result.changes.map((change) => change.after)).toMatchObject([{ state: "planned" }, { state: "identified" }]);
  });

  it("V-01c checks exact field and code reference boundaries", () => {
    expect(validateEntityFields({ ...valid, name: "A".repeat(80), technology: "T".repeat(80), responsibility: "R".repeat(500), codeRefs: Array.from({ length: 20 }, () => ({ path: "src/file.ts", symbol: null })) })).toBeNull();
    expect(validateEntityFields({ name: "" })).toBe("O nome deve ter de 1 a 80 caracteres.");
    expect(validateEntityFields({ name: "A".repeat(81) })).toBe("O nome deve ter de 1 a 80 caracteres.");
    expect(validateEntityFields({ technology: "T".repeat(81) })).toBe("A tecnologia deve ter até 80 caracteres.");
    expect(validateEntityFields({ responsibility: "R".repeat(501) })).toBe("A responsabilidade deve ter até 500 caracteres.");
    expect(validateEntityFields({ codeRefs: Array.from({ length: 21 }, () => ({ path: "src/a.ts", symbol: null })) })).toBe("Informe até 20 referências relativas sem travessia de diretório.");
    expect(validateEntityFields({ codeRefs: [{ path: "/etc/passwd", symbol: null }] })).not.toBeNull();
    expect(validateEntityFields({ codeRefs: [{ path: "src/../secret", symbol: null }] })).not.toBeNull();
  });

  it("V-01d rejects invalid connection fields and defaults a null direction", () => {
    expect(validateConnectionFields({ type: "calls" })).toBeNull();
    expect(validateConnectionFields({ protocol: "P".repeat(41) })).toBe("O protocolo deve ter até 40 caracteres.");
    expect(validateConnectionFields({ evidence: "E".repeat(501) })).toBe("A evidência deve ter até 500 caracteres.");
    expect(normalizeConnectionFields({ type: "calls", direction: null as never, protocol: null, evidence: null })).toEqual({ type: "calls", direction: "forward", protocol: null, evidence: null });
  });

  it("V-01j keeps null fields and clears only explicitly cleared values", () => {
    const current = { ...valid, technology: "Node" };
    expect(mergeEntityFields(current, { name: null, technology: null }, [])).toMatchObject({ name: "API", technology: "Node" });
    expect(mergeEntityFields(current, {}, ["technology"])).toMatchObject({ name: "API", technology: null });
    expect(mergeEntityFields({ ...current, codeRefs: [{ path: "src/api.ts", symbol: null }] }, {}, ["codeRefs"]).codeRefs).toEqual([]);
    expect(mergeConnectionFields({ type: "calls", direction: "forward", protocol: "HTTP", evidence: null }, { protocol: null }, [])).toMatchObject({ protocol: "HTTP" });
  });
});
