import { taskIssueSources, taskMapLinks, mapEntityGuides, mapEntities, mapConnections, mapRevisions } from "../src/infra/database/schema";
import { mapLinksFixture } from "./map-links-support";
import { closeTaskFixture } from "./task-api-support";
import { DrizzleMapContextDao } from "../src/infra/database/dao/map-context/drizzleMapContextDao";
import { createMapContextService } from "../src/application/services/map-context/mapContextService";

export async function mapContextFixture() {
  const world = await mapLinksFixture({ publishedTarget: true });
  await world.database.insert(taskIssueSources).values({ taskId: world.taskId, projectId: world.project.id, repositoryId: "202", repositoryNodeId: "R_202", issueNodeId: "ISSUE_41", issueNumber: 41, issueUrl: "https://github.com/acme/private/issues/41", origin: "flow_dev" });
  const [link] = await world.database.insert(taskMapLinks).values({ taskId: world.taskId, mapId: world.mapId, entityId: world.entities[0]!.id, operation: "change", intent: "Alterar API", baseRevision: 6, createdByUserId: world.ownerId, updatedByUserId: world.ownerId }).returning();
  const dao = new DrizzleMapContextDao(world.database);
  const service = createMapContextService(dao);
  return { ...world, link: link!, dao, service, close: closeTaskFixture };
}

export async function addSpec(world: Awaited<ReturnType<typeof mapContextFixture>>, path = "docs/spec.md") {
  await world.database.insert(mapEntityGuides).values({ mapId: world.mapId, entityId: world.entities[0]!.id, kind: "spec", name: "Spec", path, createdByUserId: world.ownerId });
}

export { mapConnections, mapEntities, mapRevisions };
