import { z } from "zod";

const GUIDANCE_LIMIT = 2_000;
const scope = z.object({ projectId: z.string().uuid(), taskId: z.string().uuid() }).strict();
const decision = scope.extend({ sessionId: z.string().uuid(), requestKey: z.string().uuid() });

export const executionReviewGetInputSchema = scope;
export const executionReviewAcceptInputSchema = decision.strict();
export const executionReviewGuideInputSchema = decision.extend({ guidance: z.string().min(1).max(GUIDANCE_LIMIT) }).strict();
