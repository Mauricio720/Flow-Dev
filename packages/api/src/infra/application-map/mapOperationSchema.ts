import { z } from "zod";

const nullableText = z.string().nullable();
const entityFields = z.object({ type: z.enum(["frontend", "backend", "database", "worker", "queue", "external_service"]), name: z.string(), technology: nullableText, responsibility: nullableText, state: z.enum(["planned", "identified", "inferred", "divergent"]).nullable(), codeRefs: z.array(z.object({ path: z.string(), symbol: nullableText }).strict()) }).strict();
const connectionFields = z.object({ type: z.enum(["calls", "reads", "writes", "publishes", "consumes", "depends_on"]), direction: z.enum(["forward", "both"]), protocol: nullableText, evidence: nullableText }).strict();
const entityPatch = z.object({ type: entityFields.shape.type.nullable().optional(), name: nullableText.optional(), technology: nullableText.optional(), responsibility: nullableText.optional(), state: entityFields.shape.state.optional(), codeRefs: entityFields.shape.codeRefs.nullable().optional(), parentId: nullableText.optional() }).strict();
const connectionPatch = z.object({ type: connectionFields.shape.type.nullable().optional(), direction: connectionFields.shape.direction.nullable().optional(), protocol: nullableText.optional(), evidence: nullableText.optional() }).strict();

export const mapOperationSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("create_entity"), ref: z.string(), parent: nullableText, fields: entityFields.extend({ codeRefs: entityFields.shape.codeRefs.nullable().transform((value) => value ?? []) }) }).strict(),
  z.object({ op: z.literal("update_entity"), target: z.string(), set: entityPatch, clear: z.array(z.enum(["technology", "responsibility", "codeRefs", "parentId"])).nullable().transform((value) => value ?? []) }).strict(),
  z.object({ op: z.literal("create_connection"), ref: z.string(), source: z.string(), target: z.string(), fields: connectionFields }).strict(),
  z.object({ op: z.literal("update_connection"), target: z.string(), set: connectionPatch, clear: z.array(z.enum(["protocol", "evidence"])).nullable().transform((value) => value ?? []) }).strict(),
  z.object({ op: z.enum(["remove", "restore"]), target: z.string() }).strict(),
]);
