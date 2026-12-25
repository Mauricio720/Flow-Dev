import { z } from "zod";
import { idSchema, moduleBaseSchema, textSchema, unitIdsSchema } from "../pieces";
import { LIMITS } from "../limits";
export const casesModuleSchema = moduleBaseSchema.extend({
  type: z.literal("cases"), items: z.array(z.strictObject({ id: idSchema, title: textSchema, mainUnitId: idSchema, expected: textSchema.nullable(), observed: textSchema.nullable(), impact: textSchema.nullable(), unitIds: unitIdsSchema })).max(LIMITS.cases),
});
