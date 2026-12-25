import { z } from "zod";
import { idSchema, moduleBaseSchema, outcomeSchema, textSchema, unitIdsSchema } from "../pieces";
import { LIMITS } from "../limits";
export const simulationModuleSchema = moduleBaseSchema.extend({
  type: z.literal("simulation"), mapId: idSchema.nullable(), match: z.enum(["first", "all"]),
  conditions: z.array(z.strictObject({ id: idSchema, label: textSchema, multiple: z.boolean(), options: z.array(z.strictObject({ id: idSchema, label: textSchema })).min(2).max(LIMITS.simulationOptions) })).min(1).max(LIMITS.simulationConditions),
  rules: z.array(z.strictObject({ id: idSchema, when: z.array(z.strictObject({ conditionId: idSchema, optionId: idSchema })).min(1).max(LIMITS.simulationConditions), outcome: outcomeSchema, unitIds: unitIdsSchema })).max(LIMITS.simulationRules),
  fallback: outcomeSchema.nullable(),
}).superRefine((module, context) => {
  if (module.match === "first" && module.conditions.some((condition) => condition.multiple)) context.addIssue({ code: "custom", path: ["match"], message: "Multiple conditions require match all." });
});
