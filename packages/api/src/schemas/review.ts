import { z } from "zod";
import { agentChoiceSchema } from "./plan";
import { FIX_TYPES } from "../application/services/review/reviewFixChoices";

const scope = z.object({ projectId: z.string().uuid(), taskId: z.string().uuid() }).strict();

export const reviewGetInputSchema = scope;
export const reviewContentInputSchema = scope.extend({ cycleId: z.string().uuid(), round: z.number().int().min(1) }).strict();
export const fixChoicesSchema = z.object({
  default: agentChoiceSchema,
  byType: z.array(z.object({ type: z.enum(FIX_TYPES), choice: agentChoiceSchema }).strict()).max(FIX_TYPES.length),
}).strict().superRefine((fixes, context) => {
  const types = fixes.byType.map(({ type }) => type);
  if (new Set(types).size !== types.length) context.addIssue({ code: "custom", path: ["byType"], message: "Cada tipo pode aparecer uma vez." });
});

export const reviewStartInputSchema = scope.extend({
  requestKey: z.string().uuid(),
  reviewer: agentChoiceSchema,
  fixes: fixChoicesSchema,
  partial: z.boolean(),
  allowOpenSessions: z.boolean(),
  withoutCriteria: z.boolean().default(false),
}).strict();
export const reviewRequestInputSchema = scope.extend({
  cycleId: z.string().uuid(),
  revision: z.number().int().min(1),
  action: z.enum(["stop", "retry", "accept", "fix"]),
  choice: agentChoiceSchema.optional(),
}).strict();
