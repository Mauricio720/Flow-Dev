import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { taskAcceptanceCriteria, taskExecutionReviews, taskTerminalMessages, taskTerminalSessions } from "../src/infra/database/schema";
import { CRITERIA_PATH, reviewWorld } from "./execution-review-support";
import { HOST_ID, OTHER_HOST_ID, insertFlowDevSession, insertPendingRequest } from "./session-interaction-support";
import { closeTaskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

async function readyWorld() {
  const world = await reviewWorld();
  await world.approve();
  await world.endTurn();
  const review = await world.createReview();
  const eligibleIds = async () => (await world.dao.listEligibleForRound(HOST_ID)).map((row) => row.id);
  return { ...world, review, eligibleIds };
}

describe("execution review eligibility", () => {
  it("V-05a ignores a session whose criteria are still pending approval", async () => {
    const world = await reviewWorld();
    await world.setup.database.insert(taskAcceptanceCriteria).values({ taskId: world.setup.taskId, planningDecisionId: world.decisionId, sessionId: world.session.id, path: CRITERIA_PATH, artifactId: world.criteriaArtifact.id, artifactVersion: 1, status: "pending" });
    await world.endTurn();
    await world.createReview();
    expect(await world.dao.listEligibleForRound(HOST_ID)).toEqual([]);
  });

  it("V-05b ignores a session with a pending question", async () => {
    const world = await readyWorld();
    await insertPendingRequest({ setup: world.setup, sessionId: world.session.id }, "question");
    expect(await world.eligibleIds()).toEqual([]);
  });

  it("V-05c ignores a session with a queued message", async () => {
    const world = await readyWorld();
    await world.setup.database.insert(taskTerminalMessages).values({ sessionId: world.session.id, role: "user", content: "mais uma coisa" });
    expect(await world.eligibleIds()).toEqual([]);
  });

  it("V-05d ignores a review that is already reviewing, and lists it as reviewing", async () => {
    const world = await readyWorld();
    await world.setState("reviewing", 1);
    expect(await world.eligibleIds()).toEqual([]);
    expect((await world.dao.listReviewing(HOST_ID)).map((row) => row.id)).toEqual([world.review.id]);
    expect(await world.dao.listReviewing(OTHER_HOST_ID)).toEqual([]);
  });

  it("V-05e is eligible while implementing or fixing and not once the session ended", async () => {
    const world = await readyWorld();
    expect(await world.eligibleIds()).toEqual([world.review.id]);
    await world.setState("fixing", 1);
    expect(await world.eligibleIds()).toEqual([world.review.id]);
    await world.setState("blocked", 1);
    expect(await world.eligibleIds()).toEqual([]);
    await world.setState("fixing", 1);
    await world.setup.database.update(taskTerminalSessions).set({ status: "ended" }).where(eq(taskTerminalSessions.id, world.session.id));
    expect(await world.eligibleIds()).toEqual([]);
    await world.setup.database.update(taskTerminalSessions).set({ status: "waiting", endRequestedAt: new Date() }).where(eq(taskTerminalSessions.id, world.session.id));
    expect(await world.eligibleIds()).toEqual([]);
  });

  it("V-05f finds the review of the latest execution session or nothing for the old flow", async () => {
    const world = await reviewWorld({ openedAt: new Date("2026-12-15T10:00:00Z") });
    expect(await world.dao.findLatestForTask(world.setup.taskId)).toBeNull();
    const newer = await insertFlowDevSession(world.setup, world.decisionId, { status: "waiting", route: "direct_execution", openedAt: new Date("2026-12-16T10:00:00Z") });
    expect(await world.dao.findLatestForTask(world.setup.taskId)).toBeNull();
    const review = await world.createReview({ mode: "same" }, newer.id);
    expect(await world.dao.findLatestForTask(world.setup.taskId)).toEqual(review);
    const reviewerSession = await insertFlowDevSession(world.setup, world.decisionId, { purpose: "execution_review", openedAt: new Date("2026-12-16T11:00:00Z") });
    expect(reviewerSession.purpose).toBe("execution_review");
    expect((await world.dao.findLatestForTask(world.setup.taskId))?.id).toBe(review.id);
    await world.setup.database.update(taskExecutionReviews).set({ state: "fixing" }).where(eq(taskExecutionReviews.id, review.id));
    expect((await world.dao.findLatestForTask(world.setup.taskId))?.state).toBe("fixing");
  });

  it("V-05g ignores a newer execution session that failed to launch", async () => {
    const world = await reviewWorld({ openedAt: new Date("2026-12-15T10:00:00Z") });
    const review = await world.createReview({ mode: "same" }, world.session.id);
    const failed = await insertFlowDevSession(world.setup, world.decisionId, { status: "launch_failed", route: "direct_execution", openedAt: new Date("2026-12-16T10:00:00Z") });
    await world.createReview({ mode: "same" }, failed.id);
    expect((await world.dao.findLatestForTask(world.setup.taskId))?.id).toBe(review.id);
  });
});
