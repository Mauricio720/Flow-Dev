import { z } from "zod";
import { TaskError } from "../tasks/taskErrors";

import { MAX_MAP_INTENT, MAX_MAP_TARGETS } from "./mapTargetRules";
const operations = ["create", "change", "remove", "investigate"] as const;
const entityTypes = ["frontend", "backend", "database", "worker", "queue", "external_service"] as const;
const linkedTargetSchema = z.object({ kind: z.enum(["entity", "connection"]), itemId: z.string().min(1), operation: z.enum(operations), intent: z.string().min(1).max(MAX_MAP_INTENT).refine((value) => value.trim().length > 0), baseRevision: z.number().int().nonnegative().default(0), name: z.string().default(""), type: z.string().default("") });
const proposedEntitySchema = z.object({ kind: z.literal("new_entity"), proposalId: z.string().min(1).max(100), intent: z.string().min(1).max(MAX_MAP_INTENT).refine((value) => value.trim().length > 0), name: z.string().min(1).max(80), type: z.enum(entityTypes), parentId: z.string().nullable(), technology: z.string().max(80).nullable(), responsibility: z.string().max(500).nullable() });
export const mapTargetSchema = z.discriminatedUnion("kind", [linkedTargetSchema, proposedEntitySchema]);
export const mapTargetsSchema = z.array(mapTargetSchema).max(MAX_MAP_TARGETS);

export function parseMapTargets(value: unknown) {
  const parsed = mapTargetsSchema.safeParse(value);
  if (!parsed.success) {
    const tooMany = parsed.error.issues.some((issue) => issue.code === "too_big");
    throw new TaskError(tooMany ? "input_limit" : "map_target_invalid", { mapTargets: tooMany ? "input_limit" : "map_target_invalid" });
  }
  const seenItems = new Set<string>();
  for (const target of parsed.data) {
    if (target.kind === "new_entity") continue;
    const key = `${target.kind}:${target.itemId}`;
    if (seenItems.has(key)) throw new TaskError("map_target_invalid", { mapTargets: "map_target_invalid" });
    seenItems.add(key);
  }
  return parsed.data;
}
