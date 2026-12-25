import { z } from "zod";
import { moduleBaseSchema, textSchema, unitIdsSchema } from "../pieces";
import { LIMITS } from "../limits";
export const chartModuleSchema = moduleBaseSchema.extend({
  type: z.literal("chart"), form: z.enum(["bars", "proportion"]), unit: textSchema,
  total: z.strictObject({ value: z.number().finite(), unitIds: unitIdsSchema }).nullable(),
  points: z.array(z.strictObject({ label: textSchema, value: z.number().finite(), unitIds: unitIdsSchema })).max(LIMITS.chartPoints),
});
