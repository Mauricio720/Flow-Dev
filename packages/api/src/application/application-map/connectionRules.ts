import { CONNECTION_EVIDENCE_MAX, CONNECTION_PROTOCOL_MAX } from "./mapLimits";
import type { ConnectionDirection, ConnectionFields, ConnectionType } from "./mapTypes";

const CONNECTION_TYPES: ConnectionType[] = ["calls", "reads", "writes", "publishes", "consumes", "depends_on"];
const DIRECTIONS: ConnectionDirection[] = ["forward", "both"];
export type ConnectionFieldPatch = { [Key in keyof ConnectionFields]?: ConnectionFields[Key] | null };

export function validateConnectionFields(fields: ConnectionFieldPatch) {
  if (fields.type != null && !CONNECTION_TYPES.includes(fields.type)) return "Tipo de conexão inválido.";
  if (fields.direction != null && !DIRECTIONS.includes(fields.direction)) return "Direção da conexão inválida.";
  if (fields.protocol != null && fields.protocol.length > CONNECTION_PROTOCOL_MAX) return "O protocolo deve ter até 40 caracteres.";
  if (fields.evidence != null && fields.evidence.length > CONNECTION_EVIDENCE_MAX) return "A evidência deve ter até 500 caracteres.";
  return null;
}

export function normalizeConnectionFields(fields: ConnectionFields): ConnectionFields {
  return { ...fields, direction: fields.direction ?? "forward" };
}

export function mergeConnectionFields(current: ConnectionFields, set: ConnectionFieldPatch, clear: string[]): ConnectionFields {
  const merged = { ...current, ...Object.fromEntries(Object.entries(set).filter(([, value]) => value !== null && value !== undefined)) } as ConnectionFields;
  for (const field of clear) Object.assign(merged, { [field]: null });
  return merged;
}
