import { z } from "zod";
import { moduleSchema } from "./module";
import { planSchema } from "./plan";
import { sectionSchema } from "./content";
import { LIMITS } from "./limits";
import { composedStepsSchema, goalSchema } from "./steps";

export const compositionSchema = z.strictObject({ plan: planSchema, sections: z.array(sectionSchema).max(LIMITS.sections) });
export const steppedCompositionSchema = compositionSchema.extend({ goal: goalSchema.nullable(), steps: composedStepsSchema });
export function compositionJsonSchema(stepped = false) {
  return z.toJSONSchema(stepped ? steppedCompositionSchema : compositionSchema, { reused: "ref" });
}
export function moduleJsonSchema() {
  return z.toJSONSchema(moduleSchema, { reused: "ref" });
}
