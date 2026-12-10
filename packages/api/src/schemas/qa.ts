import { z } from "zod";
import { agentChoiceSchema } from "./plan";

const scope = z.object({ projectId: z.string().uuid(), taskId: z.string().uuid() }).strict();

export const qaGetInputSchema = scope;
export const qaStartInputSchema = scope.extend({ requestKey: z.string().uuid(), qa: agentChoiceSchema, executor: agentChoiceSchema, confirmOpenSessions: z.boolean().default(false) }).strict();
export const qaRequestInputSchema = scope.extend({ cycleId: z.string().uuid(), revision: z.number().int().min(1), action: z.enum(["stop", "retry", "accept", "fix"]), qa: agentChoiceSchema.optional(), executor: agentChoiceSchema.optional() }).strict();
export const qaContentInputSchema = scope.extend({ cycleId: z.string().uuid(), round: z.number().int().min(1) }).strict();
export const qaPlanInputSchema = scope.extend({ cycleId: z.string().uuid() }).strict();
export const qaBugsInputSchema = scope.extend({ cycleId: z.string().uuid() }).strict();
