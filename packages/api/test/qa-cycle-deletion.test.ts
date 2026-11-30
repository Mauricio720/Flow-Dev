import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskPlanningDecisions, taskQaImages, taskReviewCycles, taskReviewRounds, taskTerminalSessions, tasks } from "../src/infra/database/schema";
import { purgeTaskRows } from "../src/infra/database/dao/issue-deletion/deletionPurge";
import { closeIssueDeletion, issueDeletionFixture, resetIssueDeletion, type IssueDeletionFixture } from "./issue-deletion-support";
import { seedSpecFlowTask } from "./issue-deletion-seed";

let deletion: IssueDeletionFixture;

beforeAll(async () => { deletion = await issueDeletionFixture(); });
beforeEach(() => resetIssueDeletion(deletion));
afterAll(closeIssueDeletion);

async function seedQa(deleting: IssueDeletionFixture, taskId: string, state: "reviewing" | "approved") {
  const [decision] = await deleting.database.select().from(taskPlanningDecisions).where(eq(taskPlanningDecisions.taskId, taskId));
  const cycleId = crypto.randomUUID();
  await deleting.database.insert(taskReviewCycles).values({ id: cycleId, taskId, projectId: deleting.project.id, hostId: "qa-host", startedBy: deleting.member.id, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "max", executorAgent: "codex", executorModel: "gpt-5-codex", executorEffort: "high", tasksFolder: "docs/specs/qa", partial: false, kind: "qa", state, stepRole: "qa_plan" });
  const [session] = await deleting.database.insert(taskTerminalSessions).values({ taskId, projectId: deleting.project.id, userId: deleting.member.id, planningDecisionId: decision!.id, route: "tech_spec", requestKey: crypto.randomUUID(), checkoutPath: "/work/qa", dirty: false, status: "running", runtime: "flow_dev", hostId: "qa-host", purpose: "qa", reviewCycleId: cycleId }).returning();
  await deleting.database.update(taskReviewCycles).set({ reviewSessionId: session!.id }).where(eq(taskReviewCycles.id, cycleId));
  const [round] = await deleting.database.insert(taskReviewRounds).values({ cycleId, number: 1 }).returning();
  await deleting.database.insert(taskQaImages).values({ roundId: round!.id, taskId, projectId: deleting.project.id, sourcePath: "reports/login.png", contentType: "image/png", byteSize: 4, sha256: "a".repeat(64), content: new Uint8Array([1, 2, 3, 4]) });
  return { cycleId, sessionId: session!.id };
}

describe("QA cycle deletion", () => {
  it("V-13f stops QA sessions before purging its rounds and only its stored images", async () => {
    const deletingTask = await seedSpecFlowTask(deletion.database, deletion.client, { projectId: deletion.project.id, authorId: deletion.member.id, messageCount: 1 });
    const otherTask = crypto.randomUUID();
    await deletion.database.insert(tasks).values({ id: otherTask, projectId: deletion.project.id, authorUserId: deletion.second.id, repositoryId: "202", repositoryNodeId: "R_202", status: "published", title: "Other QA task" });
    const qa = await seedQa(deletion, deletingTask.task, "reviewing");
    const otherCycleId = crypto.randomUUID();
    await deletion.database.insert(taskReviewCycles).values({ id: otherCycleId, taskId: otherTask, projectId: deletion.project.id, hostId: "qa-host", startedBy: deletion.second.id, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "max", executorAgent: "codex", executorModel: "gpt-5-codex", executorEffort: "high", tasksFolder: "docs/specs/qa", partial: false, kind: "qa", state: "approved", stepRole: "qa" });
    const [otherRound] = await deletion.database.insert(taskReviewRounds).values({ cycleId: otherCycleId, number: 1 }).returning();
    await deletion.database.insert(taskQaImages).values({ roundId: otherRound!.id, taskId: otherTask, projectId: deletion.project.id, sourcePath: "reports/other.png", failure: "not_found" });
    const stopped = await deletion.dao.cancelTaskWork(deletingTask.task, crypto.randomUUID());
    const [cycle] = await deletion.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, qa.cycleId));
    const [session] = await deletion.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, qa.sessionId));
    expect({ stopped: stopped.map(({ id }) => id), cycleState: cycle!.state, endRequested: session!.endRequestedAt !== null }).toEqual({ stopped: [qa.cycleId], cycleState: "stopped", endRequested: true });
    await deletion.database.update(taskTerminalSessions).set({ status: "ended", endedAt: new Date(), endRequestedAt: null }).where(eq(taskTerminalSessions.id, qa.sessionId));
    await purgeTaskRows(deletion.database, deletingTask.task);
    expect(await deletion.database.select().from(taskQaImages).where(eq(taskQaImages.taskId, deletingTask.task))).toEqual([]);
    expect(await deletion.database.select({ id: taskQaImages.id }).from(taskQaImages).where(eq(taskQaImages.taskId, otherTask))).toMatchObject([{ id: expect.any(String) }]);
    expect(await deletion.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, otherCycleId))).toHaveLength(1);
  });
});
