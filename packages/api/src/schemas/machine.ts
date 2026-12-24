import { z } from "zod";

const work = { projectId: z.string().uuid(), taskId: z.string().uuid() };

export const machinePreviewInputSchema = z.object(work).strict();
export const machineTransferInputSchema = z.object({ ...work, version: z.number().int().nonnegative(), force: z.boolean().default(false), withoutRemote: z.boolean().default(false) }).strict();
