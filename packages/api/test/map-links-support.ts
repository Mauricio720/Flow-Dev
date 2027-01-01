import { eq } from "drizzle-orm";
import { DrizzleMapLinkDao } from "../src/infra/database/dao/map-links/mapLinkWriter";
import { DrizzleTaskDao } from "../src/infra/database/dao/tasks/drizzleTaskDao";
import { MapLinkService } from "../src/application/services/map-links/mapLinkService";
import { mapEntities, projectMaps, taskMapLinks, tasks } from "../src/infra/database/schema";
import { closeTaskFixture, draft, seedPublishedIssue, seedTask, taskFixture } from "./task-api-support";

export async function mapLinksFixture(options: { publishedTarget?: boolean; proposalOnly?: boolean; taskStatus?: string; imported?: boolean } = {}) {
  const world = await taskFixture();
  const [map] = await world.database.insert(projectMaps).values({ projectId: world.project.id, revisionNumber: 6 }).returning();
  const entities = await world.database.insert(mapEntities).values([{ mapId: map!.id, type: "backend", name: "API" }, { mapId: map!.id, type: "database", name: "Banco" }]).returning();
  const targets = options.publishedTarget ? [{ kind: "entity", itemId: entities[0]!.id, operation: "change", intent: "Revisar API", baseRevision: 6, name: "API", type: "backend" }] : [];
  if (options.proposalOnly) targets.splice(0, targets.length, { kind: "new_entity", proposalId: crypto.randomUUID(), intent: "Criar", name: "Fila", type: "queue", parentId: null, technology: null, responsibility: null } as never);
  if (options.imported) await world.database.insert(tasks).values({ id: world.taskId, projectId: world.project.id, authorUserId: null, origin: "external", status: "imported", repositoryId: "202", repositoryNodeId: "R_202", title: draft.title });
  else await seedTask(world, { canonicalDraft: { ...draft, mapTargets: targets } });
  if (options.publishedTarget) await seedPublishedIssue(world);
  else if (!options.imported) await world.database.update(tasks).set({ status: options.taskStatus ?? "published" }).where(eq(tasks.id, world.taskId));
  const links = new DrizzleMapLinkDao(world.database, () => new Date("2026-12-31T12:00:00.000Z"));
  const service = new MapLinkService(links, new DrizzleTaskDao(world.database));
  return { ...world, mapId: map!.id, entities, links, service, close: () => closeTaskFixture() };
}

export async function saveLink(world: Awaited<ReturnType<typeof mapLinksFixture>>, itemId = world.entities[0]!.id) {
  return world.service.add({ projectId: world.project.id, taskId: world.taskId, actorUserId: world.ownerId, target: { kind: "entity", itemId, operation: "change", intent: `Alterar ${itemId}` } });
}

export async function storedLinks(world: Awaited<ReturnType<typeof mapLinksFixture>>) { return world.database.select().from(taskMapLinks).where(eq(taskMapLinks.taskId, world.taskId)); }
