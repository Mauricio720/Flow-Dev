import { z } from "zod";
import { agentChoiceSchema } from "./plan";
import { fixChoicesSchema } from "./review";

const scope = z.object({ projectId: z.string().uuid(), taskId: z.string().uuid() }).strict();
const review = z.object({ reviewer: agentChoiceSchema, fixes: fixChoicesSchema }).strict();
const qa = z.object({ qa: agentChoiceSchema, executor: agentChoiceSchema }).strict();
const regression = z.object({ runner: agentChoiceSchema, executor: agentChoiceSchema }).strict();
const publication = z.object({ choice: agentChoiceSchema, baseBranch: z.string().min(1, "Informe a base do PR.").max(255, "A base do PR deve ter no máximo 255 caracteres.") }).strict();

export const automationConfigSchema = z.object({
  roundLimit: z.number().int().min(1).max(10),
  acceptCaveats: z.boolean(),
  review: review.nullable(),
  qa: qa.nullable(),
  regression,
  publication,
}).strict();

const automationConfigInputSchema = automationConfigSchema.extend({ publication: publication.extend({ baseBranch: z.string() }) });

export const automationGetInputSchema = scope;
export const automationStartInputSchema = scope.extend({ requestKey: z.string().uuid(), config: automationConfigInputSchema, criteria: z.object({ criteriaId: z.string().uuid(), artifactVersion: z.number().int().min(1) }).strict().optional() }).strict();
export const automationChangeInputSchema = scope.extend({ revision: z.number().int().min(1) }).strict();
export const automationUpdateInputSchema = automationChangeInputSchema.extend({ config: automationConfigInputSchema }).strict();
