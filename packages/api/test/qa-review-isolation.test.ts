import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { readReviewProgress } from "../src/infra/database/dao/assigned-issues/reviewProgressReads";
import { lastActivitySql } from "../src/infra/database/dao/assigned-issues/workActivityReads";
import { taskIssueClaims, taskReviewCycles, tasks } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { world } from "./terminal-tracking-support";

afterEach(closeTaskFixture);

function cycleValues(context: Awaited<ReturnType<typeof world>>, overrides: Record<string, unknown> = {}) {
  return { taskId: context.setup.taskId, projectId: context.setup.project.id, hostId: "host-test", startedBy: context.setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "max", executorAgent: "codex", executorModel: "gpt-5-codex", executorEffort: "high", tasksFolder: "docs/specs/qa", partial: false, ...overrides } as never;
}

describe("Review reads ignore QA cycles", () => {
  it("V-12a returns the latest Review and refuses to expose a QA id through its view", async () => {
    const context = await world();
    const dao = new DrizzleReviewCycleDao(context.setup.database);
    const [review] = await context.setup.database.insert(taskReviewCycles).values(cycleValues(context, { state: "approved", startedAt: new Date("2026-11-01T00:00:00Z") })).returning();
    const [qa] = await context.setup.database.insert(taskReviewCycles).values(cycleValues(context, { kind: "qa", state: "reviewing", stepRole: "qa_plan", startedAt: new Date("2026-11-02T00:00:00Z") })).returning();
    expect(await dao.findLatest(context.setup.taskId)).toMatchObject({ id: review!.id, kind: "review" });
    expect(await dao.findOpen(context.setup.taskId)).toMatchObject({ id: qa!.id, kind: "qa" });
    expect(await dao.findByRequestKey(context.setup.ownerId, qa!.requestKey)).toBeNull();
    expect(await dao.view(qa!.id)).toBeNull();
  });

  it("V-12b derives assigned progress and activity from Review when a newer QA is final", async () => {
    const context = await world();
    const { database } = context.setup;
    const reviewAt = new Date("2100-01-01T00:00:00Z");
    const qaAt = new Date("2101-01-01T00:00:00Z");
    await database.insert(taskReviewCycles).values(cycleValues(context, { state: "reviewing", startedAt: reviewAt, updatedAt: reviewAt, reviewerAgent: "codex" }));
    await database.insert(taskReviewCycles).values(cycleValues(context, { kind: "qa", state: "approved", startedAt: qaAt, updatedAt: qaAt, reviewerAgent: "claude" }));
    const progress = await readReviewProgress(database, [context.setup.taskId]);
    const [activity] = await database.select({ value: lastActivitySql() }).from(tasks).innerJoin(taskIssueClaims, eq(taskIssueClaims.taskId, tasks.id)).where(eq(tasks.id, context.setup.taskId));
    expect(progress.get(context.setup.taskId)).toMatchObject({ state: "reviewing", reviewer: "codex" });
    expect(new Date(activity!.value).toISOString()).toBe(reviewAt.toISOString());
  });
});
