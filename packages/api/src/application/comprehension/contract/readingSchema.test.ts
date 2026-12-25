import { describe, expect, it } from "vitest";
import { parseReading, readingJsonSchema } from "./readingSchema";

const unit = (index = 0) => ({
  id: `u${index}`, role: null, statement: "Confere o documento.", kind: "requirement", force: "obligation",
  conditions: [], exceptions: [], basis: "explicit", evidence: [{ path: "spec.md", excerpt: "x".repeat(600) }], severity: null, state: null,
});

describe("reading schema v2", () => {
  it("MC V-12a accepts 120 claims, new claim kinds, and evidence excerpts up to 600 characters", () => {
    const units = Array.from({ length: 120 }, (_, index) => unit(index));
    units[0]!.kind = "task";
    units[1]!.kind = "finding";
    units[2]!.kind = "result";
    expect(parseReading({ units })).toHaveLength(120);
  });

  it("MC V-12a rejects 121 claims and evidence excerpts longer than 600 characters", () => {
    expect(parseReading({ units: Array.from({ length: 121 }, (_, index) => unit(index)) })).toBeNull();
    expect(parseReading({ units: [{ ...unit(), evidence: [{ path: "spec.md", excerpt: "x".repeat(601) }] }] })).toBeNull();
  });

  it("MC V-12a emits a strict object schema with only the required units field", () => {
    const schema = readingJsonSchema() as { type: string; properties: Record<string, unknown>; required: string[]; additionalProperties: boolean; oneOf?: unknown; allOf?: unknown; prefixItems?: unknown };
    expect(schema.type).toBe("object");
    expect(Object.keys(schema.properties)).toEqual(["units"]);
    expect(schema.required).toEqual(["units"]);
    expect(schema.additionalProperties).toBe(false);
    expect(schema.oneOf).toBeUndefined();
    expect(schema.allOf).toBeUndefined();
    expect(schema.prefixItems).toBeUndefined();
    expect(parseReading({ units: [unit()], extra: true })).toBeNull();
  });
});
