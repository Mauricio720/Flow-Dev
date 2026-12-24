import { z } from "zod";
import { blockSchema } from "./experienceBlockSchemas";
import type { ExperienceContent } from "./experienceContent";

const unitSchema = z.strictObject({
  id: z.string().min(1).max(80), role: z.string().min(1).max(80).nullable(), statement: z.string().min(1).max(1200),
  kind: z.enum(["objective", "rule", "workflow", "decision", "relationship", "example", "criterion", "reference"]),
  force: z.enum(["obligation", "prohibition", "recommendation", "restriction"]).nullable(),
  conditions: z.array(z.string().max(600)).max(20), exceptions: z.array(z.string().max(600)).max(20),
  basis: z.enum(["explicit", "interpretation", "inference", "hypothetical", "undefined"]),
  evidence: z.array(z.strictObject({ path: z.string().min(1).max(400), excerpt: z.string().min(1).max(600) })).max(12),
});

export const experienceSchema = z.strictObject({ version: z.literal(1), units: z.array(unitSchema).max(60), blocks: z.array(blockSchema).max(12) }).superRefine((content, context) => {
  const ids = new Set(content.units.map((unit) => unit.id));
  if (ids.size !== content.units.length) context.addIssue({ code: "custom", path: ["units"], message: "Unit ids must be unique." });
  const keys = content.blocks.filter((block) => block.type === "illustration").map((block) => block.key);
  if (new Set(keys).size !== keys.length) context.addIssue({ code: "custom", path: ["blocks"], message: "Illustration keys must be unique." });
  content.blocks.forEach((block, index) => checkReferences({ block, ids, context, index }));
});

function checkReferences(input: { block: z.infer<typeof blockSchema>; ids: Set<string>; context: z.RefinementCtx; index: number }) {
  const { block, ids, context, index } = input;
  const refs = [...block.unitIds];
  if (block.type === "flow") refs.push(...block.nodes.flatMap((node) => node.unitIds));
  if (block.type === "simulation") refs.push(...block.rules.flatMap((rule) => [...rule.unitIds, ...rule.outcome.unitIds]), ...block.fallback.unitIds);
  if (block.type === "comparison") refs.push(...block.scenarios.flatMap((scenario) => scenario.unitIds));
  if (refs.some((ref) => !ids.has(ref))) context.addIssue({ code: "custom", path: ["blocks", index], message: "Block references an unknown unit." });
}

export function parseExperienceContent(value: unknown) {
  const parsed = experienceSchema.safeParse(value);
  return parsed.success ? parsed.data as ExperienceContent : null;
}

export function experienceJsonSchema() {
  return z.toJSONSchema(experienceSchema);
}
