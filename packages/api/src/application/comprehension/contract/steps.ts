import { z } from "zod";
import { LIMITS } from "./limits";
import { claimSchema, idSchema, textSchema } from "./pieces";

export const composedStepSchema = z.strictObject({ id: idSchema, empty: z.boolean(), summary: claimSchema.nullable() });
export const composedStepsSchema = z.array(composedStepSchema).max(LIMITS.sections);
export const goalSchema = z.strictObject({
  statement: claimSchema, problem: claimSchema.nullable(), audience: claimSchema.nullable(), result: claimSchema.nullable(), outOfScope: claimSchema.nullable(),
});
export const readingStepSchema = z.strictObject({ id: idSchema, label: textSchema, empty: textSchema.nullable(), summary: claimSchema.nullable() });
export type Goal = z.infer<typeof goalSchema>;
