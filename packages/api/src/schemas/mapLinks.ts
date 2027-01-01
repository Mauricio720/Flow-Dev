import { z } from "zod";

const uuid = z.string().uuid();
const scope = z.object({ projectId: uuid, taskId: uuid });
const item = z.object({ projectId: uuid, kind: z.enum(["entity", "connection"]), itemId: uuid });
const mutation = z.object({ operation: z.enum(["create", "change", "remove", "investigate"]), intent: z.string().trim().min(1).max(500) });
export const mapLinksByTaskSchema = scope;
export const mapLinksByItemSchema = item.extend({ cursor: z.string().max(1024).optional(), limit: z.number().int().min(1).max(20).default(20) });
export const mapLinksAddSchema = scope.merge(item.omit({ projectId: true })).merge(mutation);
export const mapLinksUpdateSchema = scope.extend({ linkId: uuid, version: z.number().int().positive() }).merge(mutation);
export const mapLinksRemoveSchema = scope.extend({ linkId: uuid, version: z.number().int().positive() });
