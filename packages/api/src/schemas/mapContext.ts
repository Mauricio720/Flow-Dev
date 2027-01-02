import { z } from "zod";
const scope = z.object({ projectId: z.string().uuid(), taskId: z.string().uuid() });
export const mapContextByTaskSchema = scope;
export const mapContextContentSchema = scope.extend({ number: z.number().int().positive() });
