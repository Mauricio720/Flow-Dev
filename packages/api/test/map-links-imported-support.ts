import { eq } from "drizzle-orm";
import { taskIssueSnapshots, taskIssueSources, taskMapLinks, tasks } from "../src/infra/database/schema";
import type { mapLinksFixture } from "./map-links-support";

type World = Awaited<ReturnType<typeof mapLinksFixture>>;

export async function seedImportedLink(world: World, input: { number: number; entityId?: string; createdAt?: Date }) {
  const [task] = await world.database.insert(tasks).values({ projectId: world.project.id, authorUserId: null, origin: "external", status: "imported", repositoryId: "202", repositoryNodeId: "R_202", title: `Issue ${input.number}` }).returning();
  const source = (await world.database.insert(taskIssueSources).values({ taskId: task!.id, projectId: world.project.id, repositoryId: "202", repositoryNodeId: "R_202", issueNodeId: `ISSUE_${input.number}`, issueNumber: input.number, issueUrl: `https://github.com/acme/cart/issues/${input.number}`, origin: "external" }).returning())[0]!;
  const snapshot = (await world.database.insert(taskIssueSnapshots).values({ sourceId: source.id, taskId: task!.id, revision: 1, title: `Issue ${input.number}`, bodyMarkdown: "", githubUpdatedAt: new Date("2026-12-31T12:00:00.000Z"), contentHash: `hash-${input.number}`, verifiedAt: new Date("2026-12-31T12:00:00.000Z"), origin: "external" }).returning())[0]!;
  await world.database.update(taskIssueSources).set({ currentSnapshotId: snapshot.id }).where(eq(taskIssueSources.id, source.id));
  const [link] = await world.database.insert(taskMapLinks).values({ taskId: task!.id, mapId: world.mapId, entityId: input.entityId ?? world.entities[0]!.id, operation: "change", intent: "Vinculada", baseRevision: 6, createdByUserId: world.ownerId, updatedByUserId: world.ownerId, createdAt: input.createdAt }).returning();
  return { task: task!, link: link! };
}
