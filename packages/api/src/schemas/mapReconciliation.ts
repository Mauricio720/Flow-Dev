import { z } from "zod";
const scope = z.object({ projectId: z.string().uuid(), taskId: z.string().uuid() });
export const mapReconciliationGetSchema = scope;
export const mapReconciliationDecideSchema = scope.extend({ linkId: z.string().uuid(), version: z.number().int().positive(), decision: z.enum(["accepted", "rejected", "unchanged"]), reason: z.string().max(500).nullable().optional(), listHash: z.string().max(128).nullable().optional() });
export const mapReconciliationAdjustSchema = scope.extend({ linkId: z.string().uuid(), version: z.number().int().positive(), request: z.string().trim().min(1).max(2000), requestKey: z.string().uuid() });
export const mapReconciliationRetrySchema = scope.extend({ requestKey: z.string().uuid() });
export const mapReconciliationConcludeSchema = scope.extend({ version: z.number().int().positive() });
