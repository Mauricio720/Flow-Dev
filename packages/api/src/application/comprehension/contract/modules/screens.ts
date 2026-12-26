import { z } from "zod";
import { idSchema, moduleBaseSchema, textSchema, unitIdsSchema } from "../pieces";
import { LIMITS } from "../limits";
const elementSchema = z.strictObject({
  id: idSchema, area: z.enum(["top", "main", "side", "bottom"]),
  kind: z.enum(["heading", "text", "field", "select", "checkbox", "button", "link", "tabs", "list", "table", "status", "notice", "steps"]),
  label: textSchema, value: textSchema.nullable(), items: z.array(textSchema).max(LIMITS.screenItems),
  rows: z.array(textSchema).max(LIMITS.screenRows),
  tone: z.enum(["neutral", "success", "attention", "danger"]), active: z.boolean(), goTo: idSchema.nullable(),
});
const noteSchema = z.strictObject({ elementId: idSchema, text: textSchema, unitIds: unitIdsSchema });
export const screensModuleSchema = moduleBaseSchema.extend({
  type: z.literal("screens"), screens: z.array(z.strictObject({
    id: idSchema, title: textSchema, surface: z.enum(["page", "dialog", "panel"]), address: textSchema.nullable(), purpose: textSchema,
    elements: z.array(elementSchema).min(1).max(LIMITS.screenElements), notes: z.array(noteSchema).max(LIMITS.screenNotes), unitIds: unitIdsSchema,
  })).min(1).max(LIMITS.screens),
});
