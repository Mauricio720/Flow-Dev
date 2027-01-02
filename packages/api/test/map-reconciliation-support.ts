import { projectMaps, mapEntities, taskMapLinks } from "../src/infra/database/schema";
import { seedTask, taskFixture } from "./task-api-support";

export async function mapReconciliationWorld() {
  const setup = await taskFixture();
  await seedTask(setup);
  const [map] = await setup.database.insert(projectMaps).values({ projectId: setup.project.id, revisionNumber: 3 }).returning();
  const entities = await setup.database.insert(mapEntities).values([{ mapId: map!.id, type: "backend", name: "API" }, { mapId: map!.id, type: "database", name: "Banco" }, { mapId: map!.id, type: "worker", name: "Worker" }]).returning();
  const links = await setup.database.insert(taskMapLinks).values(entities.map((entity) => ({ taskId: setup.taskId, mapId: map!.id, entityId: entity.id, operation: "change", intent: `Ajustar ${entity.name}`, baseRevision: 3, createdByUserId: setup.ownerId, updatedByUserId: setup.ownerId }))).returning();
  return { setup, links };
}
