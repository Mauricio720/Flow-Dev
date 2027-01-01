import { mapConnections, mapEntities, projectMaps, taskMapLinks, tasks } from "../src/infra/database/schema";
import type { taskFixture } from "./task-api-support";

type World = Awaited<ReturnType<typeof taskFixture>>;

const OTHER_REPOSITORY = { githubId: "303", nodeId: "R_303", owner: "acme", name: "other", visibility: "private" as const, archived: false };

export async function foreignProject(world: World) {
  const project = await world.createProject(OTHER_REPOSITORY, "Other");
  await world.permissions.assign(world.ownerId, project.id, world.readerId);
  const [map] = await world.database.insert(projectMaps).values({ projectId: project.id, revisionNumber: 3 }).returning();
  const [entity, second] = await world.database.insert(mapEntities).values([{ mapId: map!.id, type: "backend", name: "API alheia" }, { mapId: map!.id, type: "database", name: "Banco alheio" }]).returning();
  const [connection] = await world.database.insert(mapConnections).values({ mapId: map!.id, sourceId: entity!.id, targetId: second!.id, type: "reads" }).returning();
  return { project, mapId: map!.id, entity: entity!, connection: connection! };
}

export async function foreignLinkedIssue(world: World) {
  const other = await foreignProject(world);
  const [task] = await world.database.insert(tasks).values({ projectId: other.project.id, authorUserId: null, origin: "external", status: "imported", repositoryId: "303", repositoryNodeId: "R_303", title: "Issue alheia" }).returning();
  const [link] = await world.database.insert(taskMapLinks).values({ taskId: task!.id, mapId: other.mapId, entityId: other.entity.id, operation: "change", intent: "Segredo alheio", baseRevision: 3, createdByUserId: world.ownerId, updatedByUserId: world.ownerId }).returning();
  return { ...other, task: task!, link: link! };
}
