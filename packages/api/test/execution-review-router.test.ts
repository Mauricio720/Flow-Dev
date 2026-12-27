import { afterEach, describe, expect, it } from "vitest";
import { createExecutionReviewController } from "../src/infra/executionReviewComposition";
import { createExecutionReviewRouter } from "../src/routers/executionReview";
import { DrizzleWorkMachineDao } from "../src/infra/database/dao/machines/drizzleWorkMachineDao";
import { taskArtifactVersions } from "../src/infra/database/schema";
import { blockedWorld, DECIDED_AT } from "./execution-review-decide-support";
import { BLOCKED_REPORT } from "./execution-review-step-support";
import { reviewWorld } from "./execution-review-support";
import { closeTaskFixture } from "./task-api-support";
import { CASA, NOTEBOOK } from "./two-machines-support";

afterEach(closeTaskFixture);

type Caught = { code: string; message: string };
const OPERATOR_REQUIRED = Object.assign(new Error("operator_required"), { reason: "operator_required" });
const GUIDANCE_LIMIT = 2000;

const decisionInput = (world: Awaited<ReturnType<typeof blockedWorld>>, overrides: Record<string, string> = {}) => ({ projectId: world.setup.project.id, taskId: world.setup.taskId, sessionId: world.session.id, requestKey: crypto.randomUUID(), ...overrides });

function routerFor(world: { setup: Awaited<ReturnType<typeof reviewWorld>>["setup"] }, hostId?: string) {
  const operators = new Set([world.setup.ownerId]);
  const workAuthorization = { requireOperate: async ({ projectId, taskId, actorId }: { projectId: string; taskId: string; actorId: string }) => { if (!operators.has(actorId)) throw OPERATOR_REQUIRED; return { projectId, taskId, actorId, sourceSnapshotId: "snapshot", claimRevision: 1 }; } };
  const controller = createExecutionReviewController(world.setup.database, { workAuthorization, repositories: { requireRead: async () => ({}) as never }, now: () => DECIDED_AT, hostId });
  const router = createExecutionReviewRouter(() => controller);
  const caller = (userId: string) => router.createCaller({ principal: { userId }, requestId: "execution-review-test" });
  return { caller };
}

async function recordBlockedRound(world: Awaited<ReturnType<typeof blockedWorld>>) {
  await world.setState("implementing", 0);
  const review = (await world.dao.findLatestForTask(world.setup.taskId))!;
  const criteria = (await world.setup.database.query.taskAcceptanceCriteria.findFirst())!;
  await world.setup.database.insert(taskArtifactVersions).values({ artifactId: world.reportArtifact.id, version: 1, skill: "execution-review", content: BLOCKED_REPORT, sha256: "r".repeat(64), byteSize: BLOCKED_REPORT.length, trigger: "stop" });
  const effects = { at: DECIDED_AT, messages: [], endSessionIds: [] };
  await world.dao.startRound({ reviewId: review.id, effects });
  await world.dao.recordRound({ reviewId: review.id, report: { criteriaId: criteria.id, reportArtifactId: world.reportArtifact.id, reportVersion: 1, verdict: "blocked", fulfilled: 3, pending: 0, blocked: 1 }, nextState: "blocked", effects });
}

describe("tasks.executionReview", () => {
  it("V-08f validates the guidance size: empty and 2001 refused, 2000 accepted", async () => {
    const world = await blockedWorld();
    const { caller } = routerFor(world);
    const attempt = (guidance: string) => caller(world.setup.ownerId).guide({ ...decisionInput(world), guidance }).then(() => null, (caught: Caught) => caught);
    expect(await attempt("")).toMatchObject({ code: "BAD_REQUEST" });
    expect(await attempt("a".repeat(GUIDANCE_LIMIT + 1))).toMatchObject({ code: "BAD_REQUEST" });
    expect(await world.stored()).toMatchObject({ state: "blocked" });
    expect(await attempt("a".repeat(GUIDANCE_LIMIT))).toBeNull();
    expect(await world.stored()).toMatchObject({ state: "fixing" });
  });

  it("V-08g reads the blocked review with rounds, reasons and the actions of the owner only", async () => {
    const world = await blockedWorld();
    await recordBlockedRound(world);
    const { caller } = routerFor(world);
    const input = { projectId: world.setup.project.id, taskId: world.setup.taskId };
    const expected = { sessionId: world.session.id, state: "blocked", reviewer: { mode: "same" }, rounds: [{ round: 1, verdict: "blocked", fulfilled: 3, pending: 0, blocked: 1, reportArtifactId: world.reportArtifact.id, reportVersion: 1, reportVersionId: expect.any(String), reportPath: world.reportArtifact.relativePath, blockedReasons: [{ id: "CA-04", reason: "evidência de CA-04" }] }], decision: null, roundLimit: null };
    expect(await caller(world.setup.ownerId).get(input)).toEqual({ ...expected, actions: ["accept", "guide"] });
    expect(await caller(world.setup.readerId).get(input)).toEqual({ ...expected, actions: [] });
  });

  it("V-03a reads rounds outside the owning machine and returns no actions", async () => {
    const world = await blockedWorld();
    await recordBlockedRound(world);
    await new DrizzleWorkMachineDao(world.setup.database).claim({ taskId: world.setup.taskId, hostId: CASA, actorId: world.setup.ownerId });
    const { caller } = routerFor(world, NOTEBOOK);
    const review = await caller(world.setup.ownerId).get({ projectId: world.setup.project.id, taskId: world.setup.taskId });
    expect(review).toMatchObject({ state: "blocked", rounds: [{ round: 1, verdict: "blocked" }], actions: [] });
    await expect(caller(world.setup.ownerId).accept(decisionInput(world))).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });
  });

  it("V-08g returns the decision after accepting and null for the old flow", async () => {
    const world = await blockedWorld();
    const { caller } = routerFor(world);
    const input = { projectId: world.setup.project.id, taskId: world.setup.taskId };
    const accepted = await caller(world.setup.ownerId).accept(decisionInput(world));
    expect(accepted.review).toMatchObject({ state: "accepted", decision: { kind: "accepted", by: "Member", at: DECIDED_AT.toISOString() }, actions: [] });
    expect(await caller(world.setup.ownerId).get(input)).toEqual(accepted.review);
    const old = await reviewWorld();
    expect(await routerFor(old).caller(old.setup.ownerId).get({ projectId: old.setup.project.id, taskId: old.setup.taskId })).toBeNull();
  });

  it("maps the decision errors: CONFLICT with the spec text, FORBIDDEN for a reader, NOT_FOUND without a review", async () => {
    const world = await blockedWorld();
    const { caller } = routerFor(world);
    const attempt = (userId: string, sessionId = world.session.id) => caller(userId).accept(decisionInput(world, { sessionId })).then(() => null, (caught: Caught) => caught);
    expect(await attempt(world.setup.readerId)).toMatchObject({ code: "FORBIDDEN" });
    await caller(world.setup.ownerId).accept(decisionInput(world));
    expect(await attempt(world.setup.ownerId)).toMatchObject({ code: "CONFLICT", message: "Essa revisão já foi decidida." });
    const old = await reviewWorld();
    const oldCaller = routerFor(old).caller(old.setup.ownerId);
    const missing = await oldCaller.accept({ projectId: old.setup.project.id, taskId: old.setup.taskId, sessionId: old.session.id, requestKey: crypto.randomUUID() }).then(() => null, (caught: Caught) => caught);
    expect(missing).toMatchObject({ code: "NOT_FOUND" });
  });
});
