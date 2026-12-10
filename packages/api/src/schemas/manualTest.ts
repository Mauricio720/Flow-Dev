import { z } from "zod";

const scope = z.object({ projectId: z.string().uuid(), taskId: z.string().uuid() }).strict();
export const manualTestGetInputSchema = scope;
export const manualTestOpenInputSchema = scope;
