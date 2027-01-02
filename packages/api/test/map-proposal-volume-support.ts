import { mapConnections, mapEntities, projectMaps, taskMapLinks } from "../src/infra/database/schema";
import { DrizzleSessionHostDao } from "../src/infra/database/dao/terminal/drizzleSessionHostDao";
import { DrizzleTerminalSessionDao } from "../src/infra/database/dao/terminal/drizzleTerminalSessionDao";
import { DrizzleMapReconciliationDao } from "../src/infra/database/dao/map-reconciliation/drizzleMapReconciliationDao";
import { MapProposalContextLoader } from "../src/infra/map-reconciliation/mapProposalContextLoader";
import { launchMapProposal } from "../src/application/services/map-reconciliation/mapProposalLaunch";
import { createTerminalLauncher } from "../src/infra/terminalComposition";
import { FileSessionContextBuilder } from "../src/infra/terminal/fileSessionContextBuilder";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { approvedWork, gitClone, linkClone, skillsFolder, temporaryFolder } from "./terminal-support";

export const ENTITY_TOTAL = 300;
export const CONNECTION_TOTAL = 600;
const NOW = new Date("2026-11-23T14:32:00Z");
type Setup = Awaited<ReturnType<typeof approvedWork>>;

export const entityName = (index: number) => `Servico ${String(index).padStart(3, "0")}`;

export async function volumeWorld(body: string, Context = FileSessionContextBuilder) {
  const setup = await approvedWork(body);
  const clone = await gitClone();
  await linkClone(setup, clone);
  const ids = await seedVolume(setup);
  await new DrizzleSessionHostDao(setup.database).beat({ hostId: machineIdentity(), workerId: "worker-test", heartbeatAt: NOW });
  const state = await temporaryFolder("state-");
  const env = { XDG_STATE_HOME: state, HOME: await temporaryFolder("home-"), FLOW_DEV_SKILLS_DIR: await skillsFolder([]), FLOW_DEV_TERMINAL_ENABLED: "true" };
  const launcher = createTerminalLauncher(setup.database, { env, context: new Context(env), tools: { has: async () => true }, now: () => NOW, resolveAccount: async () => null });
  const open = () => openProposal({ setup, clone, linkId: ids.linkId, launcher });
  return { setup, clone, state, ids, open };
}

async function seedVolume(setup: Setup) {
  const [map] = await setup.database.insert(projectMaps).values({ projectId: setup.project.id, revisionNumber: 3 }).returning();
  const entities = await setup.database.insert(mapEntities).values(Array.from({ length: ENTITY_TOTAL }, (_item, index) => ({ mapId: map!.id, type: "backend", name: entityName(index) }))).returning();
  const connections = await setup.database.insert(mapConnections).values(Array.from({ length: CONNECTION_TOTAL }, (_item, index) => ({ mapId: map!.id, sourceId: entities[index % ENTITY_TOTAL]!.id, targetId: entities[(index + 1 + Math.floor(index / ENTITY_TOTAL)) % ENTITY_TOTAL]!.id, type: "calls", direction: "forward" }))).returning();
  const [link] = await setup.database.insert(taskMapLinks).values({ taskId: setup.taskId, mapId: map!.id, entityId: entities[0]!.id, operation: "change", intent: "Ajustar o servico", baseRevision: 3, createdByUserId: setup.ownerId, updatedByUserId: setup.ownerId }).returning();
  return { linkId: link!.id, all: [...entities, ...connections, link!, map!].map((item) => item.id) };
}

async function openProposal({ setup, clone, linkId, launcher }: { setup: Setup; clone: string; linkId: string; launcher: ReturnType<typeof createTerminalLauncher> }) {
  const dao = new DrizzleMapReconciliationDao(setup.database);
  const reconciliation = await dao.ensureForTree({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a", revisionFrom: 3 });
  const run = (await dao.createRun({ reconciliationId: reconciliation.id, linkIds: [linkId], request: "Propor", requestedBy: setup.ownerId, hostId: machineIdentity(), agent: "claude", model: "opus", effort: "high" }))!;
  const planning = new DrizzleTerminalSessionDao(setup.database);
  const sessions = { findById: async () => ({ checkoutPath: clone, branch: "", userId: setup.ownerId }) as never, approvedPlanning: (taskId: string) => planning.approvedPlanning(taskId) };
  const candidate = { taskId: setup.taskId, projectId: setup.project.id, hostId: machineIdentity(), linkIds: [linkId], removedLinkIds: [] };
  const loaded = await new MapProposalContextLoader(setup.database, sessions).load({ candidate, run, regressionSessionId: "regression", codeTree: "tree-a" });
  const sessionId = launchMapProposal({ run, taskId: setup.taskId, projectId: setup.project.id, actorId: loaded.actorId, prompt: loaded.prompt, dataFile: loaded.dataFile, launcher });
  return { run, sessionId };
}
