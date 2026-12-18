import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { taskExecutionReviewRounds, taskExecutionReviews, taskTerminalSessions } from "../src/infra/database/schema";
import { applyMigration } from "./database";
import { reviewWorld } from "./execution-review-support";
import { closeTaskFixture } from "./task-api-support";
import { sessionValues } from "./terminal-tracking-support";

afterEach(closeTaskFixture);

async function violated(operation: Promise<unknown>) {
  try {
    await operation;
    return null;
  } catch (error) {
    return (error as { cause?: { constraint_name?: string } }).cause?.constraint_name ?? "other";
  }
}

describe("0070 execution reviews migration", () => {
  it("V-01e enforces the reviewer, guidance, round and session constraints", async () => {
    const world = await reviewWorld();
    const { setup, session } = world;
    const base = { taskId: setup.taskId, executionSessionId: session.id, reviewerMode: "same" };
    const insert = (overrides: Record<string, unknown> = {}) => setup.database.insert(taskExecutionReviews).values({ ...base, ...overrides } as never).returning();
    expect(await violated(insert({ reviewerModel: "gpt-5" }))).toBe("task_execution_reviews_reviewer_check");
    expect(await violated(insert({ reviewerMode: "other", reviewerAgent: "codex" }))).toBe("task_execution_reviews_reviewer_check");
    expect(await violated(insert({ guidance: "x".repeat(2001), decidedByUserId: setup.ownerId, decidedAt: new Date(), decisionRequestKey: crypto.randomUUID() }))).toBe("task_execution_reviews_guidance_check");
    expect(await violated(insert({ guidance: "orientação" }))).toBe("task_execution_reviews_decision_check");
    const [review] = await insert();
    expect(review).toMatchObject({ state: "implementing", round: 0, reviewerSessionId: null });
    expect(await violated(insert())).toBe("task_execution_reviews_session_unique");
    expect(await violated(setup.database.update(taskExecutionReviews).set({ round: -1 }))).toBe("task_execution_reviews_round_check");
    expect(await violated(setup.database.update(taskExecutionReviews).set({ state: "accepted" }))).toBe("task_execution_reviews_accepted_check");
    const reviewerSession = await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, world.decisionId, { purpose: "execution_review" })).returning();
    expect(reviewerSession[0]!.purpose).toBe("execution_review");
  });

  it("V-01e keeps a single report per round and cascades from the session", async () => {
    const world = await reviewWorld();
    const { setup, session } = world;
    const criteria = await world.approve();
    const [review] = await setup.database.insert(taskExecutionReviews).values({ taskId: setup.taskId, executionSessionId: session.id, reviewerMode: "same" }).returning();
    const round = { reviewId: review!.id, round: 1, criteriaId: criteria.id, reportArtifactId: world.reportArtifact.id, reportVersion: 1, verdict: "pending", fulfilled: 3, pending: 1, blocked: 0 };
    const insertRound = (overrides: Record<string, unknown> = {}) => setup.database.insert(taskExecutionReviewRounds).values({ ...round, ...overrides });
    await insertRound();
    expect(await violated(insertRound())).toBe("task_execution_review_rounds_review_round_unique");
    expect(await violated(insertRound({ round: 2, verdict: "done" }))).toBe("task_execution_review_rounds_verdict_check");
    expect(await violated(insertRound({ round: 3, pending: -1 }))).toBe("task_execution_review_rounds_counts_check");
    await setup.database.delete(taskTerminalSessions).where(eq(taskTerminalSessions.id, session.id));
    expect(await setup.database.select().from(taskExecutionReviews)).toEqual([]);
    expect(await setup.database.select().from(taskExecutionReviewRounds)).toEqual([]);
  });

  it("V-01e rolls back the tables and the purpose", async () => {
    const world = await reviewWorld();
    const { setup, decisionId } = world;
    const [reviewerSession] = await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { purpose: "execution_review" })).returning();
    await applyMigration(setup.client, "0070_execution_reviews_rollback");
    const [tables] = await setup.client`select to_regclass('task_execution_reviews') as reviews, to_regclass('task_execution_review_rounds') as rounds`;
    expect(tables).toEqual({ reviews: null, rounds: null });
    const [removed] = await setup.client`select id from task_terminal_sessions where id = ${reviewerSession!.id}`;
    expect(removed).toBeUndefined();
    await expect(setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { purpose: "execution_review" }))).rejects.toThrow();
    await applyMigration(setup.client, "0070_execution_reviews");
  });
});
