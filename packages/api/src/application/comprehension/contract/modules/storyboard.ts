import { z } from "zod";
import { idSchema, moduleBaseSchema, textSchema, unitIdsSchema } from "../pieces";
import { LIMITS } from "../limits";
export const storyboardModuleSchema = moduleBaseSchema.extend({
  type: z.literal("storyboard"), frames: z.array(z.strictObject({
    id: idSchema, title: textSchema, actor: textSchema, action: textSchema, observable: textSchema,
    elements: z.array(z.strictObject({ kind: z.enum(["heading", "text", "field", "button", "list", "status"]), label: textSchema, emphasized: z.boolean() })).max(LIMITS.storyboardElements),
    criteriaUnitIds: unitIdsSchema, unitIds: unitIdsSchema,
    next: z.array(z.strictObject({ frameId: idSchema, label: textSchema })).max(LIMITS.storyboardElements),
  })).min(1).max(LIMITS.storyboardFrames),
});
