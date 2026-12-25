import { z } from "zod";
import { LIMITS } from "./limits";

export const idSchema = z.string().min(1).max(LIMITS.idLength);
export const textSchema = z.string().min(1).max(LIMITS.textLength);
export const unitIdsSchema = z.array(idSchema).min(1).max(LIMITS.units);
export const senseSchema = z.enum(["structure", "decision", "behavior", "attention", "constraint", "source"]);
export const emphasisSchema = z.enum(["lead", "standard", "compact"]);
export const depthSchema = z.enum(["essential", "detail"]);
export const moduleBaseSchema = z.strictObject({
  id: idSchema, questionId: idSchema.nullable(), title: textSchema, unitIds: unitIdsSchema,
  emphasis: emphasisSchema, depth: depthSchema,
});
export const claimSchema = z.strictObject({ text: textSchema, unitIds: unitIdsSchema });
export const outcomeSchema = z.strictObject({ title: textSchema, detail: textSchema, highlights: z.array(idSchema).max(LIMITS.highlights), unitIds: unitIdsSchema });
export const codeLineSchema = z.strictObject({ text: z.string().max(LIMITS.evidenceExcerpt), change: z.enum(["added", "removed"]).nullable(), note: z.string().max(LIMITS.evidenceExcerpt).nullable() });
export const paneSchema = z.strictObject({ title: textSchema, verdict: z.enum(["right", "wrong", "neutral"]), body: textSchema.nullable(), unitIds: unitIdsSchema, code: z.strictObject({ language: idSchema, lines: z.array(codeLineSchema).max(LIMITS.codeLines) }).nullable() });
export const aspectSchema = z.strictObject({ id: idSchema, label: textSchema, explanation: textSchema, unitIds: unitIdsSchema, marks: z.array(z.strictObject({ pane: z.number().int().min(0).max(1), lines: z.array(z.number().int().min(1).max(LIMITS.codeLines)).max(LIMITS.codeLines) })).max(2) });
