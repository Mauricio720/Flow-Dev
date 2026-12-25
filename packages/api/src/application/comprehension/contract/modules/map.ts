import { z } from "zod";
import { idSchema, moduleBaseSchema, senseSchema, textSchema, unitIdsSchema } from "../pieces";
import { LIMITS } from "../limits";
export const mapModuleSchema = moduleBaseSchema.extend({
  type: z.literal("map"), arrangement: z.enum(["layers", "hub", "scopes"]),
  regions: z.array(z.strictObject({ id: idSchema, label: textSchema, sense: senseSchema })).max(LIMITS.mapRegions),
  nodes: z.array(z.strictObject({ id: idSchema, label: textSchema, detail: textSchema, sense: senseSchema, regionId: idSchema.nullable(), unitIds: unitIdsSchema })).max(LIMITS.mapNodes),
  edges: z.array(z.strictObject({ from: idSchema, to: idSchema, label: textSchema.nullable(), conditional: z.boolean(), unitIds: unitIdsSchema })).max(LIMITS.mapEdges),
});
