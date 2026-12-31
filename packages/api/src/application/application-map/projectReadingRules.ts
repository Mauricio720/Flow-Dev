import type { MapAgentOutput, Operation } from "./mapOperations";
import type { MapEntity } from "./mapTypes";

export const PROJECT_READING_KIND = "project_reading";
export const PROJECT_READING_MESSAGE = "Montar mapa do projeto";
export const PROJECT_READING_NESTED_LEVELS = 1;
export const NO_APPLICATION_CODE_MESSAGE = "O repositório ainda não tem código de aplicação para ler. O mapa continua vazio; descreva a primeira parte do sistema para começar.";

const CODE_FILE = /\.(?:[cm]?[jt]sx?|vue|svelte|astro|py|rb|php|go|rs|java|kt|kts|scala|swift|cs|fs|vb|c|cc|cpp|h|hpp|m|mm|dart|ex|exs|erl|clj|lua|r|sql|html?)$/iu;
const CONFIG_FILE = /\.config\.[cm]?[jt]s$/iu;
const KEY_FILE = /(?:\.(?:pem|key|p12|pfx|ppk|jks|keystore)|(?:^|\/)id_(?:rsa|dsa|ecdsa|ed25519))$/iu;
type CreateEntity = Extract<Operation, { op: "create_entity" }>;

export function isReadableProjectPath(path: string) {
  const parts = path.split("/");
  return !path.includes("\\") && !KEY_FILE.test(path) && parts.every((part) => part.length > 0 && !part.startsWith("."));
}

export function hasApplicationCode(paths: string[]) {
  return paths.some((path) => CODE_FILE.test(path) && !CONFIG_FILE.test(path));
}

export function hasActiveEntities(entities: Pick<MapEntity, "removedAt">[]) {
  return entities.some((entity) => entity.removedAt === null);
}

export function shapeProjectReading(output: MapAgentOutput, knownPaths: Set<string>): MapAgentOutput {
  if (output.kind !== "changes") return { ...output, kind: "answer", operations: [] };
  const entities = output.operations.flatMap((operation) => operation.op === "create_entity" ? [withEvidence(operation, knownPaths)] : []);
  const connections = output.operations.filter((operation) => operation.op === "create_connection");
  return { ...output, operations: [...parentsFirst(entities), ...connections] };
}

function withEvidence(operation: CreateEntity, knownPaths: Set<string>): CreateEntity {
  const codeRefs = operation.fields.codeRefs.filter((reference) => knownPaths.has(reference.path));
  return { ...operation, fields: { ...operation.fields, codeRefs, state: codeRefs.length ? "identified" : "inferred" } };
}

function parentsFirst(entities: CreateEntity[]) {
  const waiting = [...entities];
  const refs = new Set(entities.map((entity) => entity.ref));
  const sorted: CreateEntity[] = [];
  while (waiting.length) {
    const next = waiting.findIndex((entity) => entity.parent === null || !refs.has(entity.parent));
    const [entity] = waiting.splice(Math.max(next, 0), 1);
    refs.delete(entity!.ref);
    sorted.push(entity!);
  }
  return sorted;
}
