import { z } from "zod";
import { moduleSchema } from "./module";
import { planSchema } from "./plan";
import { sectionSchema } from "./content";
import { LIMITS } from "./limits";

export const compositionSchema = z.strictObject({ plan: planSchema, sections: z.array(sectionSchema).max(LIMITS.sections) });
export function compositionJsonSchema() {
  return z.toJSONSchema(compositionSchema, { reused: "ref" });
}
export function moduleJsonSchema() {
  return z.toJSONSchema(moduleSchema, { reused: "ref" });
}
