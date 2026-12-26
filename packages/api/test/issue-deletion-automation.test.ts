import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { purgeTaskRows } from "../src/infra/database/dao/issue-deletion/deletionPurge";
import { taskAutomationEvents, taskAutomations, taskPublications } from "../src/infra/database/schema";
import { automationConfig } from "./automation-support";
import { closeIssueDeletion, issueDeletionFixture, resetIssueDeletion, type IssueDeletionFixture } from "./issue-deletion-support";
import { seedSpecFlowTask } from "./issue-deletion-seed";

let fixture: IssueDeletionFixture;
beforeAll(async () => { fixture = await issueDeletionFixture(); });
beforeEach(() => resetIssueDeletion(fixture));
afterAll(closeIssueDeletion);

describe("issue deletion automation cleanup", () => {
  it("purges automation, events and its publication with the task", async () => {
    const seeded = await seedSpecFlowTask(fixture.database, fixture.client, { projectId: fixture.project.id, authorId: fixture.member.id });
    const [publication] = await fixture.database.insert(taskPublications).values({ taskId: seeded.task, projectId: fixture.project.id, hostId: "host-test", startedBy: fixture.member.id, requestKey: crypto.randomUUID(), agent: "codex", model: "gpt-5-codex", effort: "high", branch: "flow/issue-41", baseBranch: "main", issueReference: "closes", state: "opened", prUrl: "https://github.com/acme/private/pull/41", finishedAt: new Date() }).returning();
    const [automation] = await fixture.database.insert(taskAutomations).values({ taskId: seeded.task, projectId: fixture.project.id, hostId: "host-test", startedBy: fixture.member.id, state: "completed", stage: "publication", config: automationConfig, stageRules: { roundLimit: 3, acceptCaveats: false }, publicationId: publication!.id, requestKey: crypto.randomUUID(), endedAt: new Date() }).returning();
    await fixture.database.insert(taskAutomationEvents).values({ automationId: automation!.id, kind: "paused", stage: "publication", detail: "Publicação iniciada" });
    await purgeTaskRows(fixture.database, seeded.task);
    expect(await fixture.database.select().from(taskAutomations).where(eq(taskAutomations.id, automation!.id))).toEqual([]);
    expect(await fixture.database.select().from(taskAutomationEvents).where(eq(taskAutomationEvents.automationId, automation!.id))).toEqual([]);
    expect(await fixture.database.select().from(taskPublications).where(eq(taskPublications.id, publication!.id))).toEqual([]);
  });
});
