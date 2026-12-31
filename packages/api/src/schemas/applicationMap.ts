import { z } from "zod";

const project = { projectId: z.string().uuid() };
const request = { ...project, requestId: z.string().uuid() };
const positions = z.array(z.object({ entityId: z.string().uuid(), x: z.number().int(), y: z.number().int() }).strict()).min(1).max(50);

export const applicationMapViewInput = z.object({ ...project, known: z.object({ revision: z.number().int().nonnegative(), layout: z.number().int().nonnegative() }).strict().optional() }).strict();
export const applicationMapHistoryInput = z.object({ ...project, itemId: z.string().uuid(), cursor: z.number().int().positive().optional() }).strict();
export const applicationMapChatInput = z.object({ ...project, cursor: z.number().int().positive().optional() }).strict();
export const applicationMapSendInput = z.object({ ...project, requestKey: z.string().min(1).max(200), message: z.string().min(1).max(4000), levelId: z.string().uuid().nullable(), selected: z.object({ kind: z.enum(["entity", "connection"]), id: z.string().uuid() }).strict().nullable() }).strict();
export const applicationMapStartReadingInput = z.object({ ...project, requestKey: z.string().min(1).max(200) }).strict();
export const applicationMapRetryInput = z.object({ ...request, requestKey: z.string().min(1).max(200) }).strict();
export const applicationMapRequestInput = z.object(request).strict();
export const applicationMapConfirmRemovalInput = z.object({ ...request, listHash: z.string().min(1) }).strict();
export const applicationMapMovePositionsInput = z.object({ ...project, positions }).strict();
