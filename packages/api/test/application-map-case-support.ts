import type { Operation } from "../src/application/application-map/mapOperations";
import type { ReadReference } from "../src/application/application-map/mapReferences";
import type { ConnectionType, EntityType } from "../src/application/application-map/mapTypes";
import type { MapChatClaim } from "../src/application/database/dao/mapChatWorkerDao";
import { MapChangeService } from "../src/application/services/application-map/mapChangeService";
import { MapChatService } from "../src/application/services/application-map/mapChatService";
import { RepositoryAccessService } from "../src/application/services/projects/repositoryAccessService";
import { DrizzleMapChatDao } from "../src/infra/database/dao/application-map/drizzleMapChatDao";
import { DrizzleMapChatWorkerDao } from "../src/infra/database/dao/application-map/drizzleMapChatWorkerDao";
import { DrizzleMapDao } from "../src/infra/database/dao/application-map/drizzleMapDao";
import type { Fixture } from "./fixture";
import { applicationMapWorld } from "./application-map-support";

export const CHOICE = { provider: "claude", model: "sonnet", effort: "medium" } as const;
export const NOW = new Date("2026-12-30T12:00:00.000Z");
export type CaseWorld = Awaited<ReturnType<typeof mapCaseWorld>>;
type Actor = { userId: string };

export function repositoryAccess(state: Fixture) {
  return new RepositoryAccessService(state.dao, state.permissions, state.authorization, state.github);
}

export async function mapCaseWorld() {
  const world = await applicationMapWorld();
  await world.state.authorize(world.state.member.id);
  await world.state.authorize(world.state.admin.id);
  return world;
}

export async function claimRequest(world: CaseWorld, actor: Actor, at = NOW): Promise<MapChatClaim> {
  const chat = new MapChatService(new DrizzleMapChatDao(world.state.database, () => at), repositoryAccess(world.state), () => "host-ana");
  await chat.send(actor, { projectId: world.project.id, requestKey: `${actor.userId}-${at.getTime()}`, message: "Mude o mapa", levelId: null, selected: null });
  return (await new DrizzleMapChatWorkerDao(world.state.database, () => at).claim("host-ana"))!;
}

export function applyOperations(world: CaseWorld, input: { claim: MapChatClaim; operations: Operation[]; references?: ReadReference[]; at?: Date }) {
  const { claim, operations, references = [], at = NOW } = input;
  const service = new MapChangeService(new DrizzleMapDao(world.state.database), repositoryAccess(world.state), () => at);
  return service.apply({ claim, references, choice: CHOICE, output: { kind: "changes", message: "Feito.", operations } });
}

export function referenceTo(alias: string, kind: ReadReference["kind"], row: { id: string; version: number }): ReadReference {
  return { alias, kind, id: row.id, version: row.version };
}

export function createEntityOp(ref: string, type: EntityType, name: string) {
  return { op: "create_entity" as const, ref, parent: null as string | null, fields: { type, name, technology: null, responsibility: null, state: null, codeRefs: [] } };
}

export function connectOp(source: string, target: string, type: ConnectionType): Operation {
  return { op: "create_connection", ref: `${source}-${type}-${target}`, source, target, fields: { type, direction: "forward", protocol: null, evidence: null } };
}

export function renameOp(target: string, name: string): Operation {
  return { op: "update_entity", target, set: { name }, clear: [] };
}
