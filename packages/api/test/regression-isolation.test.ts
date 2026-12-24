import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { readReviewProgress } from "../src/infra/database/dao/assigned-issues/reviewProgressReads";
import { DrizzleManualTestTriggerDao } from "../src/infra/database/dao/drizzleManualTestTriggerDao";
import { lockSessionWithFolder } from "../src/infra/database/dao/terminal/lockedSessionFolder";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { taskReviewCycles, taskTerminalSessions } from "../src/infra/database/schema";
import { ownTask } from "./manual-test-trigger-test-support";
import { closeTaskFixture } from "./task-api-support";
import { sessionValues, world } from "./terminal-tracking-support";

afterEach(closeTaskFixture);

async function addCycle(context: Awaited<ReturnType<typeof world>>, kind: "review" | "qa" | "regression", state: "reviewing" | "approved") {
  const [row] = await context.setup.database.insert(taskReviewCycles).values({ taskId: context.setup.taskId, projectId: context.setup.project.id, hostId: "regression-isolation", startedBy: context.setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "high", executorAgent: "claude", executorModel: "sonnet", executorEffort: "high", tasksFolder: "docs/specs/login", partial: false, kind, state, stepRole: kind === "regression" ? "regression" : kind === "qa" ? "qa" : "review", endedAt: state === "approved" ? new Date("2026-11-29T12:00:00Z") : null }).returning();
  return row!;
}

async function addSession(context: Awaited<ReturnType<typeof world>>, cycleId: string, purpose: "qa_execute" | "regression" | "regression_execute") {
  const [row] = await context.setup.database.insert(taskTerminalSessions).values(sessionValues(context.setup, context.decisionId, { purpose, reviewCycleId: cycleId, hostId: "regression-isolation", status: "ended", endedAt: new Date("2026-11-29T12:00:00Z") })).returning();
  return row!;
}

describe("Regression isolation", () => {
  it("V-08a does not request manual test guides for Regression while QA still qualifies", async () => {
    const context = await world();
    await ownTask(context.setup, "regression-isolation");
    const regression = await addCycle(context, "regression", "approved");
    const qa = await addCycle(context, "qa", "approved");
    const regressionSession = await addSession(context, regression.id, "regression_execute");
    const qaSession = await addSession(context, qa.id, "qa_execute");
    await context.setup.database.update(taskReviewCycles).set({ executeSessionId: regressionSession.id }).where(eq(taskReviewCycles.id, regression.id));
    await context.setup.database.update(taskReviewCycles).set({ executeSessionId: qaSession.id }).where(eq(taskReviewCycles.id, qa.id));
    const candidates = await new DrizzleManualTestTriggerDao(context.setup.database).settledCycles("regression-isolation");
    expect(candidates.map((candidate) => candidate.kind)).toEqual(["qa"]);
  });

  it("V-08b captures Regression edits in the cycle folder without plan attribution", async () => {
    const context = await world();
    const regression = await addCycle(context, "regression", "reviewing");
    const session = await addSession(context, regression.id, "regression");
    const locked = await lockSessionWithFolder(context.setup.database, session.id);
    expect(locked?.captureFolder).toBe("docs/specs/login");
  });

  it("V-08c keeps the latest Review and QA rows and review progress independent of a newer Regression", async () => {
    const context = await world();
    const review = await addCycle(context, "review", "approved");
    const qa = await addCycle(context, "qa", "approved");
    await addCycle(context, "regression", "reviewing");
    const cycles = new DrizzleReviewCycleDao(context.setup.database);
    const [latestReview, latestQa] = await Promise.all([cycles.findLatestByKind(context.setup.taskId, "review"), cycles.findLatestByKind(context.setup.taskId, "qa")]);
    expect({ review: latestReview?.id, qa: latestQa?.id }).toEqual({ review: review.id, qa: qa.id });
    expect(await readReviewProgress(context.setup.database, [context.setup.taskId])).toEqual(new Map());
  });
});
