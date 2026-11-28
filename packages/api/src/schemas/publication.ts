import { z } from "zod";
import { agentChoiceSchema } from "./plan";

const scope = z.object({ projectId: z.string().uuid(), taskId: z.string().uuid() }).strict();
export const publicationGetInputSchema = scope;
export const publicationStartInputSchema = scope.extend({ requestKey: z.string().uuid(), baseBranch: z.string(), choice: agentChoiceSchema }).strict();
