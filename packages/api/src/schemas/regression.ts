import { z } from "zod";
import { agentChoiceSchema } from "./plan";

const scope = z.object({ projectId: z.string().uuid(), taskId: z.string().uuid() }).strict();

export const regressionGetInputSchema = scope;
export const regressionStartInputSchema = scope.extend({ requestKey: z.string().uuid(), runner: agentChoiceSchema, executor: agentChoiceSchema, confirmOpenSessions: z.boolean().default(false) }).strict();
export const regressionRequestInputSchema = scope.extend({ cycleId: z.string().uuid(), revision: z.number().int().min(1), action: z.enum(["stop", "retry", "fix", "accept"]), runner: agentChoiceSchema.optional(), executor: agentChoiceSchema.optional() }).strict();
export const regressionContentInputSchema = scope.extend({ cycleId: z.string().uuid(), round: z.number().int().min(1) }).strict();
