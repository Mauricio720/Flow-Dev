import { z } from "zod";
import { idSchema, moduleBaseSchema, senseSchema, textSchema, unitIdsSchema } from "../pieces";
import { LIMITS } from "../limits";
const step = z.strictObject({ id: idSchema, label: textSchema, detail: textSchema, sense: senseSchema, inputs: z.array(textSchema).max(LIMITS.conditions), outputs: z.array(textSchema).max(LIMITS.conditions), unitIds: unitIdsSchema });
export const journeyModuleSchema = moduleBaseSchema.extend({
  type: z.literal("journey"), variant: z.enum(["process", "timeline", "states"]), steps: z.array(step).min(1).max(LIMITS.journeySteps),
  edges: z.array(z.strictObject({ from: idSchema, to: idSchema, label: textSchema.nullable() })).max(LIMITS.journeyEdges),
  scenarios: z.array(z.strictObject({ id: idSchema, label: textSchema, stepIds: z.array(idSchema).min(1), unitIds: unitIdsSchema })).max(LIMITS.journeyScenarios),
});
