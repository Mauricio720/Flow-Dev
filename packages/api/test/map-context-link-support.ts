import { eq } from "drizzle-orm";
import { expect } from "vitest";
import { mapEntities, projectMaps, taskIssueSources, taskMapLinks } from "../src/infra/database/schema";
import type { readySetup } from "./terminal-open-support";

export async function linkMapTarget(setup: Awaited<ReturnType<typeof readySetup>>["setup"]) {
  const [map] = await setup.database.insert(projectMaps).values({ projectId: setup.project.id, revisionNumber: 0 }).returning();
  const [entity] = await setup.database.insert(mapEntities).values({ mapId: map!.id, type: "backend", name: "API", state: "identified", responsibility: "Recebe pedidos", codeRefs: [{ path: "src/api.ts", symbol: "route" }] }).returning();
  await setup.database.insert(taskMapLinks).values({ taskId: setup.taskId, mapId: map!.id, entityId: entity!.id, operation: "change", intent: "Alterar API", baseRevision: 0, createdByUserId: setup.ownerId, updatedByUserId: setup.ownerId });
  const sources = await setup.database.select().from(taskIssueSources).where(eq(taskIssueSources.taskId, setup.taskId));
  expect(sources).toHaveLength(1);
}
