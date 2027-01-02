import { and, eq } from "drizzle-orm";
import { MapReconciliationReader } from "../src/application/services/map-reconciliation/mapReconciliationReader";
import { MapReconciliationService } from "../src/application/services/map-reconciliation/mapReconciliationService";
import { DrizzleMapDao } from "../src/infra/database/dao/application-map/drizzleMapDao";
import type { DrizzleMapReconciliationDao } from "../src/infra/database/dao/map-reconciliation/drizzleMapReconciliationDao";
import { proposalRemoval, readProposalMap } from "../src/infra/database/dao/map-reconciliation/mapProposalRemoval";
import { mapRequirementReader } from "../src/infra/mapSituationComposition";
import { mapEntities, mapRevisions, projectMaps } from "../src/infra/database/schema";
import type { CycleBase } from "./map-cycle-steps";

export function cycleActions(world: CycleBase, dao: DrizzleMapReconciliationDao) {
  const { database, taskId, ownerId, project } = world.setup;
  const scope = { taskId, projectId: project.id };
  const service = new MapReconciliationService(dao, undefined, undefined, async (input) => {
    const map = await readProposalMap(database, input);
    return map.snapshot ? proposalRemoval(input.operations, map.snapshot, map.references) : null;
  });
  const latest = async () => (await dao.readLatest(scope))!;
  const current = async () => dao.read({ ...scope, codeTree: world.state.tree });
  const proposal = async (name: string) => (await latest()).proposals.find((item) => item.linkId === world.links.find((link) => link.intent === `Ajustar ${name}`)!.id)!;
  const decide = async (name: string, decision: "accepted" | "rejected" | "unchanged", reason?: string) => {
    const found = await proposal(name);
    const map = await readProposalMap(database, scope);
    const listHash = proposalRemoval(found.operations, map.snapshot!, map.references).listHash;
    return service.decide({ ...scope, codeTree: world.state.tree, linkId: found.linkId, version: found.version, decision, reason, listHash, actorId: ownerId });
  };
  const conclude = async () => service.conclude({ ...scope, codeTree: world.state.tree, version: (await latest()).reconciliation.version, actorId: ownerId, hostId: world.state.host });
  const adjust = async (name: string, request: string) => service.adjust({ ...scope, codeTree: world.state.tree, linkId: (await proposal(name)).linkId, version: (await proposal(name)).version, request, requestKey: crypto.randomUUID(), hostId: world.state.host, actorId: ownerId, agent: "codex", model: "gpt-6.1", effort: "high" });
  const situation = () => new MapReconciliationReader(dao, mapRequirementReader(database)).situation({ ...scope, codeTree: world.state.tree });
  return { scope, service, latest, current, proposal, decide, conclude, adjust, situation, ...mapReaders(world) };
}

function mapReaders(world: CycleBase) {
  const { database, project, taskId } = world.setup;
  const entity = async (name: string) => (await database.select().from(mapEntities).where(eq(mapEntities.name, name)))[0]!;
  const snapshot = async () => (await new DrizzleMapDao(database).snapshot(project.id))!;
  const revision = async () => (await database.select().from(projectMaps).where(eq(projectMaps.projectId, project.id)))[0]!.revisionNumber;
  const revisions = () => database.select().from(mapRevisions).where(and(eq(mapRevisions.taskId, taskId)));
  return { entity, snapshot, revision, revisions };
}
