import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { purgeTaskRows } from "../src/infra/database/dao/issue-deletion/deletionPurge";
import { DrizzleComprehensionDao } from "../src/infra/database/dao/comprehension/drizzleComprehensionDao";
import { comprehensionExperiences, comprehensionImages, comprehensionOpenings, comprehensionRequests, tasks } from "../src/infra/database/schema";
import { WORK_DOCUMENT_SOURCE, workDocumentRef } from "../src/schemas/workDocument";
import { sourceHash } from "../src/application/comprehension/sourceHash";
import { seedImage } from "./comprehension-service-support";
import { seedSpecFlowTask } from "./issue-deletion-seed";
import { closeIssueDeletion, issueDeletionFixture, type IssueDeletionFixture } from "./issue-deletion-support";

let deletion: IssueDeletionFixture;

beforeAll(async () => { deletion = await issueDeletionFixture(); });
afterAll(closeIssueDeletion);

const FILES = [{ path: "spec.md", text: "# Mesmo texto\n" }];

async function seedExperience(sourceType: string, sourceRef: string, scope?: string) {
  const { database, project, member } = deletion;
  const dao = new DrizzleComprehensionDao(database);
  const request = await dao.enqueueText({ projectId: project.id, profile: "spec", sourceHash: sourceHash(FILES, scope), contractVersion: 2, files: FILES, unread: [], sourceType, sourceRef, hostId: "host", requestedBy: member.id });
  await dao.recordOpening({ userId: member.id, projectId: project.id, sourceType, sourceRef }, request.experienceId);
  await seedImage({ database } as never, request.experienceId, "mapa");
  return request.experienceId;
}

const documentOf = (taskId: string, kind: "spec" | "criteria" | "report" = "spec") => seedExperience(WORK_DOCUMENT_SOURCE, workDocumentRef({ kind, taskId, id: crypto.randomUUID() }), `${taskId}:${kind}`);

describe("comprehension of a deleted issue", () => {
  it("CA-11 CA-22 removes the experiences of its documents and keeps every other one", async () => {
    const { database, client, project, member } = deletion;
    const { task } = await seedSpecFlowTask(database, client, { projectId: project.id, authorId: member.id, messageCount: 1 });
    const otherTask = crypto.randomUUID();
    await database.insert(tasks).values({ id: otherTask, projectId: project.id, authorUserId: member.id, repositoryId: "202", repositoryNodeId: "R_202", status: "published", title: "Outra" });
    for (const kind of ["spec", "criteria", "report"] as const) await documentOf(task, kind);
    const kept = [await documentOf(otherTask), await seedExperience("project-guide", "c2tpbGw")].sort();
    await purgeTaskRows(database, task);
    const experiences = await database.select({ id: comprehensionExperiences.id }).from(comprehensionExperiences);
    expect(experiences.map(({ id }) => id).sort()).toEqual(kept);
    for (const table of [comprehensionRequests, comprehensionImages, comprehensionOpenings]) {
      const rows = await database.select({ experienceId: table.experienceId }).from(table);
      expect(rows.map(({ experienceId }) => experienceId).sort()).toEqual(kept);
    }
  });
});
