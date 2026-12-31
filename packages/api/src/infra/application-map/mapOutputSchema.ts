import { z } from "zod";
import type { MapAgentOutput } from "../../application/application-map/mapOperations";
import { mapOperationSchema } from "./mapOperationSchema";

const MAX_OPERATIONS = 60;
const MAX_READING_OPERATIONS = 900;
const READING_OPERATIONS = ["create_entity", "create_connection"];
const MAX_MESSAGE_LENGTH = 4_000;
const outputSchema = (maxOperations: number) => z.object({ kind: z.enum(["changes", "question", "answer"]), message: z.string().refine((value) => { const length = Array.from(value).length; return length >= 1 && length <= MAX_MESSAGE_LENGTH; }), operations: z.array(mapOperationSchema).max(maxOperations) }).strict();

export function parseMapAgentOutput(output: unknown) { return parseOutput(output, MAX_OPERATIONS); }

export function parseProjectReadingOutput(output: unknown) { return parseOutput(output, MAX_READING_OPERATIONS); }

function parseOutput(output: unknown, maxOperations: number): MapAgentOutput | null {
  const parsed = outputSchema(maxOperations).safeParse(output);
  if (!parsed.success) return null;
  if (parsed.data.kind !== "changes" && parsed.data.operations.length > 0) return { ...parsed.data, operations: [] };
  return parsed.data as MapAgentOutput;
}

export function mapAgentJsonSchema() { return agentJsonSchema(operationVariants(), MAX_OPERATIONS); }

export function projectReadingJsonSchema() {
  const variants = operationVariants().filter((item) => READING_OPERATIONS.includes(item.name));
  return agentJsonSchema(variants, MAX_READING_OPERATIONS);
}

function agentJsonSchema(variants: ReturnType<typeof operationVariants>, maxItems: number) {
  const items = { anyOf: variants.map((item) => item.schema) };
  return object(["kind", "message", "operations"], { kind: { type: "string", enum: ["changes", "question", "answer"] }, message: { type: "string", minLength: 1, maxLength: MAX_MESSAGE_LENGTH }, operations: { type: "array", maxItems, items } });
}

function operationVariants() {
  const nullable = (type: string, values?: string[]) => ({ type: [type, "null"], ...(values ? { enum: [...values, null] } : {}) });
  const entity = object(["type", "name", "technology", "responsibility", "state", "codeRefs"], { type: enumValue("frontend", "backend", "database", "worker", "queue", "external_service"), name: { type: "string" }, technology: nullable("string"), responsibility: nullable("string"), state: enumValue("planned", "identified", "inferred", "divergent", true), codeRefs: { type: ["array", "null"], items: object(["path", "symbol"], { path: { type: "string" }, symbol: nullable("string") }) } });
  const connection = object(["type", "direction", "protocol", "evidence"], { type: enumValue("calls", "reads", "writes", "publishes", "consumes", "depends_on"), direction: enumValue("forward", "both"), protocol: nullable("string"), evidence: nullable("string") });
  const entityPatch = object(["type", "name", "technology", "responsibility", "state", "codeRefs", "parentId"], { type: enumValue("frontend", "backend", "database", "worker", "queue", "external_service", true), name: nullable("string"), technology: nullable("string"), responsibility: nullable("string"), state: enumValue("planned", "identified", "inferred", "divergent", true), codeRefs: { type: ["array", "null"], items: object(["path", "symbol"], { path: { type: "string" }, symbol: nullable("string") }) }, parentId: nullable("string") });
  const connectionPatch = object(["type", "direction", "protocol", "evidence"], { type: enumValue("calls", "reads", "writes", "publishes", "consumes", "depends_on", true), direction: enumValue("forward", "both", true), protocol: nullable("string"), evidence: nullable("string") });
  return [
    variant("create_entity", ["ref", "parent", "fields"], { ref: { type: "string" }, parent: nullable("string"), fields: entity }),
    variant("update_entity", ["target", "set", "clear"], { target: { type: "string" }, set: entityPatch, clear: { type: ["array", "null"], items: { type: "string", enum: ["technology", "responsibility", "codeRefs", "parentId"] } } }),
    variant("create_connection", ["ref", "source", "target", "fields"], { ref: { type: "string" }, source: { type: "string" }, target: { type: "string" }, fields: connection }),
    variant("update_connection", ["target", "set", "clear"], { target: { type: "string" }, set: connectionPatch, clear: { type: ["array", "null"], items: { type: "string", enum: ["protocol", "evidence"] } } }),
    variant("remove", ["target"], { target: { type: "string" } }),
    variant("restore", ["target"], { target: { type: "string" } }),
  ];
}

function object(required: string[], properties: Record<string, unknown>) { return { type: "object", additionalProperties: false, required, properties }; }
function enumValue(...values: (string | boolean)[]) { const nullable = values.at(-1) === true; const options = nullable ? values.slice(0, -1) : values; return { type: nullable ? ["string", "null"] : "string", enum: [...options, ...(nullable ? [null] : [])] }; }
function variant(op: string, required: string[], properties: Record<string, unknown>) { return { name: op, schema: object(["op", ...required], { op: { type: "string", enum: [op] }, ...properties }) }; }
