import { z } from "zod";
import { LIMITS } from "./limits";
import type { UnitV2 } from "./unit";

export const readingUnitSchema = z.strictObject({
  id: z.string().min(1).max(LIMITS.idLength),
  role: z.string().min(1).max(LIMITS.idLength).nullable(),
  statement: z.string().min(1).max(LIMITS.textLength),
  kind: z.enum(["objective", "rule", "workflow", "decision", "relationship", "example", "criterion", "reference", "requirement", "task", "finding", "result"]),
  force: z.enum(["obligation", "prohibition", "recommendation", "restriction"]).nullable(),
  conditions: z.array(z.string().max(LIMITS.detailLength)).max(LIMITS.conditions),
  exceptions: z.array(z.string().max(LIMITS.detailLength)).max(LIMITS.exceptions),
  basis: z.enum(["explicit", "interpretation", "inference", "hypothetical", "undefined"]),
  evidence: z.array(z.strictObject({ path: z.string().min(1).max(LIMITS.pathLength), excerpt: z.string().min(1).max(LIMITS.evidenceExcerpt) })).max(LIMITS.evidenceItems),
  severity: z.string().nullable(),
  state: z.enum(["planned", "done", "passed", "failed", "not_run", "unknown"]).nullable(),
});

const readingSchema = z.strictObject({ units: z.array(readingUnitSchema).max(LIMITS.units) });

export function parseReading(value: unknown): UnitV2[] | null {
  const parsed = readingSchema.safeParse(value);
  return parsed.success ? parsed.data.units as UnitV2[] : null;
}

export function readingJsonSchema() {
  return z.toJSONSchema(readingSchema);
}
