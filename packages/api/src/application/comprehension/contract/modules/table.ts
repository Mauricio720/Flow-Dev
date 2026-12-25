import { z } from "zod";
import { idSchema, moduleBaseSchema, textSchema } from "../pieces";
import { LIMITS } from "../limits";
export const tableModuleSchema = moduleBaseSchema.extend({
  type: z.literal("table"), columns: z.array(textSchema).min(1).max(LIMITS.tableColumns),
  rows: z.array(z.strictObject({ cells: z.array(z.strictObject({ text: z.string().max(LIMITS.detailLength), stateUnitId: idSchema.nullable() })).max(LIMITS.tableColumns), unitIds: z.array(idSchema).min(1) })).max(LIMITS.tableRows),
});
