import { z } from "zod";
import { idSchema, moduleBaseSchema, textSchema, unitIdsSchema } from "../pieces";
import { LIMITS } from "../limits";
export const illustrationModuleSchema = moduleBaseSchema.extend({
  type: z.literal("illustration"), key: idSchema, purpose: textSchema, scene: textSchema,
  analogy: z.array(z.strictObject({ element: textSchema, concept: textSchema, unitIds: unitIdsSchema })).max(LIMITS.illustrationMatches),
});
