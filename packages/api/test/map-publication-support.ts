import { createWorkCodeService } from "../src/infra/workCodeComposition";
import { DrizzleMapReconciliationDao } from "../src/infra/database/dao/map-reconciliation/drizzleMapReconciliationDao";
import { mapEntities, projectMaps, taskMapLinks, taskMapProposals, taskMapReconciliations } from "../src/infra/database/schema";
import { eq } from "drizzle-orm";
import type { TaskFixture } from "./task-api-support";

type Setup = Pick<TaskFixture, "database" | "taskId" | "ownerId" | "project">;

export async function linkTwoTargets(setup: Setup) {
  const [map] = await setup.database.insert(projectMaps).values({ projectId: setup.project.id, revisionNumber: 1 }).returning();
  const entities = await setup.database.insert(mapEntities).values([{ mapId: map!.id, type: "backend", name: "API" }, { mapId: map!.id, type: "worker", name: "Worker" }]).returning();
  return setup.database.insert(taskMapLinks).values(entities.map((entity) => ({ taskId: setup.taskId, mapId: map!.id, entityId: entity.id, operation: "change", intent: `Ajustar ${entity.name}`, baseRevision: 1, createdByUserId: setup.ownerId, updatedByUserId: setup.ownerId }))).returning();
}

export async function proposeTargets(setup: Setup, linkIds: string[]) {
  const scope = { taskId: setup.taskId, projectId: setup.project.id };
  const codeTree = await createWorkCodeService(setup.database).current(scope);
  const dao = new DrizzleMapReconciliationDao(setup.database);
  const reconciliation = await dao.ensureForTree({ ...scope, codeTree: codeTree!, revisionFrom: 1 });
  await setup.database.insert(taskMapProposals).values(linkIds.map((linkId) => ({ reconciliationId: reconciliation.id, linkId, outcome: "unchanged", operations: [], itemVersions: {}, explanation: "Igual" })));
  const runInput = { reconciliationId: reconciliation.id, linkIds, request: "Proponha", hostId: "host", agent: "claude", model: "opus", effort: "high" };
  const conclude = () => setup.database.update(taskMapReconciliations).set({ state: "concluded", concludedAt: new Date() }).where(eq(taskMapReconciliations.id, reconciliation.id));
  const decide = (linkId: string) => setup.database.update(taskMapProposals).set({ decision: "accepted" }).where(eq(taskMapProposals.linkId, linkId));
  return { dao, reconciliation, runInput, conclude, decide };
}
