import { describe, expect, it } from "vitest";
import { compositionJsonSchema } from "./compositionSchema";

type Schema = Record<string, unknown>;

function resolve(node: Schema, definitions: Schema): Schema {
  const reference = node.$ref;
  if (typeof reference !== "string") return node;
  const key = reference.split("/").at(-1) ?? "";
  return (definitions[key] as Schema | undefined) ?? {};
}

function objects(root: Schema, definitions: Schema): Schema[] {
  const found: Schema[] = [];
  const visit = (value: unknown) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return;
    const node = resolve(value as Schema, definitions);
    if (node.type === "object") found.push(node);
    for (const child of Object.values((node.properties as Schema | undefined) ?? {})) visit(child);
    for (const key of ["items", "additionalProperties"]) if (node[key]) visit(node[key]);
    for (const key of ["anyOf", "oneOf", "allOf", "prefixItems"]) for (const child of (node[key] as unknown[] | undefined) ?? []) visit(child);
  };
  visit(root);
  return found;
}

function shapeDepth(node: Schema, definitions: Schema, seen = new Set<string>()): number {
  if (typeof node.$ref === "string") {
    if (seen.has(node.$ref)) return 0;
    seen.add(node.$ref);
    return shapeDepth(resolve(node, definitions), definitions, seen);
  }
  const increments = node.type === "object" || node.type === "array" ? 1 : 0;
  const children = [...Object.values((node.properties as Schema | undefined) ?? {}), ...(node.items ? [node.items] : []), ...((node.prefixItems as unknown[] | undefined) ?? []), ...((node.anyOf as unknown[] | undefined) ?? []), ...((node.oneOf as unknown[] | undefined) ?? [])];
  return increments + Math.max(0, ...children.map((child) => shapeDepth(child as Schema, definitions, new Set(seen))));
}

describe("composition schema", () => {
  it.each([false, true])("MC V-12a CA-01 resolves all references and validates every strict object and tuple (stepped: %s)", (stepped) => {
    const schema = compositionJsonSchema(stepped) as Schema;
    const definitions = schema.$defs as Schema;
    const found = objects(schema, definitions);
    expect(found.length).toBeGreaterThan(20);
    for (const object of found) {
      const properties = Object.keys((object.properties as Schema | undefined) ?? {}).sort();
      expect(object.additionalProperties).toBe(false);
      expect([...(object.required as string[])].sort()).toEqual(properties);
      for (const union of [object.oneOf, object.anyOf].filter(Array.isArray) as unknown[][]) expect(union.length).toBeGreaterThan(0);
      if (object.prefixItems) expect(object.prefixItems).toHaveLength(2);
    }
    expect(JSON.stringify(schema).length).toBeLessThan(100_000);
  });

  it.each([false, true])("MC V-12c CA-01 counts only resolved object and list levels and stays within ten (stepped: %s)", (stepped) => {
    const schema = compositionJsonSchema(stepped) as Schema;
    expect(shapeDepth(schema, schema.$defs as Schema)).toBe(10);
  });

  it("CA-16 asks for the steps only when the document has a sequence", () => {
    expect(Object.keys((compositionJsonSchema() as Schema).properties as Schema)).toEqual(["plan", "sections"]);
    expect(Object.keys((compositionJsonSchema(true) as Schema).properties as Schema)).toEqual(["plan", "sections", "goal", "steps"]);
  });
});
