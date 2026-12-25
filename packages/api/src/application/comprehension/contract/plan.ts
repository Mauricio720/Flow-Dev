import { z } from "zod";
import { claimSchema, idSchema, textSchema, unitIdsSchema } from "./pieces";
import { LIMITS } from "./limits";
export const questionSchema = z.strictObject({
  id: idSchema, text: textSchema, priority: z.union([z.literal(1), z.literal(2), z.literal(3)]), difficulty: textSchema,
  representation: z.string().min(1).max(40), why: textSchema, learns: textSchema.nullable(),
  unitIds: unitIdsSchema, assumptions: z.array(textSchema).max(LIMITS.assumptions),
});
export const planSchema = z.strictObject({ mentalModel: textSchema, typicalMistake: claimSchema.nullable(), questions: z.array(questionSchema).max(LIMITS.questions) }).nullable();
export type Question = z.infer<typeof questionSchema>;
export type Plan = Exclude<z.infer<typeof planSchema>, null>;
