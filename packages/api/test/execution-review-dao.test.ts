import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { taskExecutionReviews, taskTerminalMessages, taskTerminalSessions } from "../src/infra/database/schema";
import type { ReviewEffects } from "../src/application/database/dao/executionReviewDao";
import { reviewWorld } from "./execution-review-support";
import { closeTaskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

const NOW = new Date("2026-12-16T14:05:00Z");
const noEffects: ReviewEffects = { at: NOW, messages: [], endSessionIds: [] };
const CODEX_REVIEWER = { mode: "other", agent: "codex", model: "gpt-5", effort: "high" } as const;

describe("execution review dao", () => {
  it("V-01f creates the review implementing at round 0 with the reviewer choice", async () => {
    const world = await reviewWorld();
    const same = await world.createReview();
    expect(same).toMatchObject({ state: "implementing", round: 0, reviewer: { mode: "same" }, reviewerSessionId: null, executionSessionId: world.session.id });
    const other = await reviewWorld();
    const created = await other.createReview(CODEX_REVIEWER);
    expect(created.reviewer).toEqual(CODEX_REVIEWER);
    expect(await other.dao.findBySession(other.session.id)).toEqual(created);
  });

  it("V-01f starts a round, queues the message and refuses to start twice", async () => {
    const world = await reviewWorld();
    const review = await world.createReview();
    const effects = { ...noEffects, messages: [{ sessionId: world.session.id, content: "Revise" }] };
    const started = await world.dao.startRound({ reviewId: review.id, effects });
    expect(started).toMatchObject({ state: "reviewing", round: 1 });
    expect(await world.dao.startRound({ reviewId: review.id, effects })).toBeNull();
    const messages = await world.setup.database.select().from(taskTerminalMessages).where(eq(taskTerminalMessages.sessionId, world.session.id));
    expect(messages.map((message) => [message.role, message.content])).toEqual([["user", "Revise"]]);
  });

  it("V-01f records a round with counts and verdict and moves the state", async () => {
    const world = await reviewWorld();
    const criteria = await world.approve();
    const review = await world.createReview();
    expect(await world.dao.recordRound({ reviewId: review.id, report: { criteriaId: criteria.id, reportArtifactId: world.reportArtifact.id, reportVersion: 1, verdict: "pending", fulfilled: 3, pending: 1, blocked: 0 }, nextState: "fixing", effects: noEffects })).toBeNull();
    await world.dao.startRound({ reviewId: review.id, effects: noEffects });
    const fix = { sessionId: world.session.id, content: "Corrija" };
    const recorded = await world.dao.recordRound({ reviewId: review.id, report: { criteriaId: criteria.id, reportArtifactId: world.reportArtifact.id, reportVersion: 1, verdict: "pending", fulfilled: 3, pending: 1, blocked: 0 }, nextState: "fixing", effects: { ...noEffects, messages: [fix] } });
    expect(recorded).toMatchObject({ state: "fixing", round: 1 });
    const rounds = await world.dao.listRounds(review.id);
    expect(rounds).toMatchObject([{ round: 1, verdict: "pending", fulfilled: 3, pending: 1, blocked: 0, reportVersion: 1 }]);
    const [message] = await world.setup.database.select().from(taskTerminalMessages).where(eq(taskTerminalMessages.sessionId, world.session.id));
    expect(message?.content).toBe("Corrija");
  });

  it("V-01f requests the end of the sessions when the round approves", async () => {
    const world = await reviewWorld();
    const criteria = await world.approve();
    const review = await world.createReview();
    await world.dao.startRound({ reviewId: review.id, effects: noEffects });
    const report = { criteriaId: criteria.id, reportArtifactId: world.reportArtifact.id, reportVersion: 1, verdict: "approved" as const, fulfilled: 4, pending: 0, blocked: 0 };
    await world.dao.recordRound({ reviewId: review.id, report, nextState: "approved", effects: { ...noEffects, endSessionIds: [world.session.id] } });
    const [session] = await world.setup.database.select({ endRequestedAt: taskTerminalSessions.endRequestedAt }).from(taskTerminalSessions).where(eq(taskTerminalSessions.id, world.session.id));
    expect(session?.endRequestedAt).toEqual(NOW);
  });

  it("V-01f decides once per request key and replays the original decision", async () => {
    const world = await reviewWorld();
    const review = await world.createReview();
    await world.setState("blocked", 2);
    const requestKey = crypto.randomUUID();
    const input = { reviewId: review.id, decision: "guide" as const, guidance: "use o dublê de e-mail dos testes", actorId: world.setup.ownerId, requestKey, effects: { ...noEffects, messages: [{ sessionId: world.session.id, content: "Orientação" }] } };
    const first = await world.dao.decide(input);
    expect(first.outcome).toBe("decided");
    expect(first.record).toMatchObject({ state: "fixing", guidance: "use o dublê de e-mail dos testes", decidedByUserId: world.setup.ownerId, decidedAt: NOW, decisionRequestKey: requestKey });
    const replay = await world.dao.decide(input);
    expect(replay.outcome).toBe("replayed");
    expect(await world.dao.decide({ ...input, requestKey: crypto.randomUUID() })).toMatchObject({ outcome: "already_decided" });
    const messages = await world.setup.database.select().from(taskTerminalMessages).where(eq(taskTerminalMessages.sessionId, world.session.id));
    expect(messages).toHaveLength(1);
    const [row] = await world.setup.database.select({ round: taskExecutionReviews.round }).from(taskExecutionReviews);
    expect(row?.round).toBe(2);
  });

  it("V-01f rolls the state back when an effect fails", async () => {
    const world = await reviewWorld();
    const review = await world.createReview();
    await world.setState("blocked", 1);
    const input = { reviewId: review.id, decision: "accept" as const, guidance: null, actorId: world.setup.ownerId, requestKey: crypto.randomUUID(), effects: { ...noEffects, messages: [{ sessionId: crypto.randomUUID(), content: "x" }] } };
    await expect(world.dao.decide(input)).rejects.toThrow();
    expect(await world.dao.findBySession(world.session.id)).toMatchObject({ state: "blocked", decidedByUserId: null });
  });
});
