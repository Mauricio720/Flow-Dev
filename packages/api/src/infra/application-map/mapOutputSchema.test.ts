import { describe, expect, it } from "vitest";
import { mapAgentJsonSchema, parseMapAgentOutput } from "./mapOutputSchema";

describe("map agent output contract", () => {
  it("V-07d accepts contract output and rejects invalid or unknown operations", () => {
    expect(parseMapAgentOutput({ kind: "changes", message: "feito", operations: [] })).toEqual({ kind: "changes", message: "feito", operations: [] });
    expect(parseMapAgentOutput({ kind: "changes", message: "", operations: [] })).toBeNull();
    expect(parseMapAgentOutput({ kind: "unknown", message: "feito", operations: [] })).toBeNull();
    expect(parseMapAgentOutput({ kind: "changes", message: "feito", operations: [{ op: "unknown" }] })).toBeNull();
  });

  it("V-07e accepts 60 operations and rejects 61", () => {
    const operations = Array.from({ length: 60 }, () => ({ op: "remove", target: "e1" }));
    expect(parseMapAgentOutput({ kind: "changes", message: "feito", operations })?.operations).toHaveLength(60);
    expect(parseMapAgentOutput({ kind: "changes", message: "feito", operations: [...operations, operations[0]] })).toBeNull();
  });

  it("V-07g sends a bounded schema with required fields and closed objects", () => {
    const schema = mapAgentJsonSchema();
    expect(shapeDepth(schema)).toBeLessThanOrEqual(10);
    expect(objectsAreClosedAndRequired(schema)).toBe(true);
  });
  it("V-07g accepts each operation with null optional values in both schemas", () => {
    const operations = [
      { op: "create_entity", ref: "new", parent: null, fields: { type: "backend", name: "API", technology: null, responsibility: null, state: null, codeRefs: null } },
      { op: "update_entity", target: "e1", set: { type: null, name: null, technology: null, responsibility: null, state: null, codeRefs: null, parentId: null }, clear: null },
      { op: "create_connection", ref: "edge", source: "e1", target: "e2", fields: { type: "calls", direction: "forward", protocol: null, evidence: null } },
      { op: "update_connection", target: "c1", set: { type: null, direction: null, protocol: null, evidence: null }, clear: null },
      { op: "remove", target: "e1" }, { op: "restore", target: "r1" },
    ];
    for (const operation of operations) {
      const output = { kind: "changes", message: "feito", operations: [operation] };
      expect(matchesSchema(mapAgentJsonSchema(), output), operation.op).toBe(true);
      expect(parseMapAgentOutput(output), operation.op).not.toBeNull();
    }
    expect(parseMapAgentOutput({ kind: "changes", message: "feito", operations: [operations[0]] })?.operations[0]).toMatchObject({ fields: { codeRefs: [] } });
    expect(parseMapAgentOutput({ kind: "changes", message: "feito", operations: [operations[1]] })?.operations[0]).toMatchObject({ clear: [] });
    const explicit = { op: "update_entity", target: "e1", set: { type: "database", name: "Dados", technology: "SQL", responsibility: "guardar", state: "identified", codeRefs: [{ path: "src/db.ts", symbol: null }], parentId: "e2" }, clear: ["parentId", "codeRefs"] };
    const output = { kind: "changes", message: "feito", operations: [explicit] };
    expect(matchesSchema(mapAgentJsonSchema(), output)).toBe(true);
    expect(parseMapAgentOutput(output)?.operations).toEqual([explicit]);
  });

  it("V-07g rejects invalid enum, clear, reference and code reference shapes", () => {
    const set = { type: null, name: null, technology: null, responsibility: null, state: null, codeRefs: null, parentId: null };
    for (const operation of [
      { op: "update_entity", target: "e1", set: { ...set, type: "invalid" }, clear: [] },
      { op: "update_entity", target: "e1", set, clear: ["name"] },
      { op: "update_entity", target: null, set, clear: [] },
      { op: "update_entity", target: "e1", set: { ...set, codeRefs: [{ path: null, symbol: null }] }, clear: [] },
    ]) {
      const output = { kind: "changes", message: "feito", operations: [operation] };
      expect(matchesSchema(mapAgentJsonSchema(), output)).toBe(false);
      expect(parseMapAgentOutput(output)).toBeNull();
    }
    expect(schemaArraysHaveItems(mapAgentJsonSchema())).toBe(true);
    expect(JSON.stringify(mapAgentJsonSchema())).not.toContain("oneOf");
  });

});

function shapeDepth(value: unknown): number {
  if (!value || typeof value !== "object") return 0;
  const node = value as Record<string, unknown>;
  const increment = node.type === "object" || node.type === "array" || (Array.isArray(node.type) && node.type.includes("array")) ? 1 : 0;
  const children = [...Object.values((node.properties as Record<string, unknown> | undefined) ?? {}), ...(node.items ? [node.items] : []), ...((node.anyOf as unknown[] | undefined) ?? [])];
  return increment + Math.max(0, ...children.map(shapeDepth));
}

function objectsAreClosedAndRequired(value: unknown): boolean {
  if (!value || typeof value !== "object") return true;
  const record = value as Record<string, unknown>;
  if (record.type === "object" && (record.additionalProperties !== false || !Array.isArray(record.required))) return false;
  return Object.values(record).every(objectsAreClosedAndRequired);
}

function schemaArraysHaveItems(value: unknown): boolean {
  if (!value || typeof value !== "object") return true;
  const node = value as Record<string, unknown>;
  if ((node.type === "array" || (Array.isArray(node.type) && node.type.includes("array"))) && !node.items) return false;
  return Object.values(node).every(schemaArraysHaveItems);
}

type TestSchema = { anyOf?: TestSchema[]; enum?: unknown[]; type?: string | string[]; maxItems?: number; items?: TestSchema; required?: string[]; properties?: Record<string, TestSchema> };

function matchesSchema(schema: unknown, value: unknown): boolean {
  const node = schema as TestSchema;
  if (node.anyOf) return node.anyOf.some((variant: unknown) => matchesSchema(variant, value));
  if (node.enum && !node.enum.includes(value)) return false;
  const type = value === null ? "null" : Array.isArray(value) ? "array" : typeof value;
  if (node.type && !(Array.isArray(node.type) ? node.type : [node.type]).includes(type)) return false;
  if (type === "array") return (node.maxItems === undefined || (value as unknown[]).length <= node.maxItems) && (value as unknown[]).every((item) => Boolean(node.items) && matchesSchema(node.items, item));
  if (type !== "object") return true;
  const object = value as Record<string, unknown>;
  return (node.required ?? []).every((key) => key in object) && Object.keys(object).every((key) => key in (node.properties ?? {}) && matchesSchema(node.properties?.[key], object[key]));
}
