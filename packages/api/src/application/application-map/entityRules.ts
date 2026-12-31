import { ENTITY_CODE_REFS_MAX, ENTITY_NAME_MAX, ENTITY_RESPONSIBILITY_MAX, ENTITY_TECHNOLOGY_MAX } from "./mapLimits";
import type { CodeRef, EntityFields, EntityState, EntityType } from "./mapTypes";

const ENTITY_TYPES: EntityType[] = ["frontend", "backend", "database", "worker", "queue", "external_service"];
const ENTITY_STATES: EntityState[] = ["planned", "identified", "inferred", "divergent"];
export type EntityFieldPatch = { [Key in keyof EntityFields]?: EntityFields[Key] | null };

export function validateEntityFields(fields: EntityFieldPatch) {
  if (fields.type != null && !ENTITY_TYPES.includes(fields.type)) return "Tipo de entidade inválido.";
  if (fields.state != null && !ENTITY_STATES.includes(fields.state)) return "Estado da entidade inválido.";
  if (fields.name != null && (!fields.name.trim() || fields.name.length > ENTITY_NAME_MAX)) return "O nome deve ter de 1 a 80 caracteres.";
  if (fields.technology != null && fields.technology.length > ENTITY_TECHNOLOGY_MAX) return "A tecnologia deve ter até 80 caracteres.";
  if (fields.responsibility != null && fields.responsibility.length > ENTITY_RESPONSIBILITY_MAX) return "A responsabilidade deve ter até 500 caracteres.";
  if (fields.codeRefs && !validCodeRefs(fields.codeRefs)) return "Informe até 20 referências relativas sem travessia de diretório.";
  return null;
}

export function mergeEntityFields(current: EntityFields, set: EntityFieldPatch, clear: string[]): EntityFields {
  const merged = { ...current, ...Object.fromEntries(Object.entries(set).filter(([, value]) => value !== null && value !== undefined)) } as EntityFields;
  for (const field of clear) Object.assign(merged, { [field]: field === "codeRefs" ? [] : null });
  return merged;
}

function validCodeRefs(refs: CodeRef[]) {
  return refs.length <= ENTITY_CODE_REFS_MAX && refs.every((ref) => ref.path.length > 0 && !ref.path.startsWith("/") && !/^[A-Za-z]:/.test(ref.path) && !ref.path.split(/[\\/]/).includes(".."));
}
