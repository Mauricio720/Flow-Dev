import { afterEach, describe, expect, it } from "vitest";
import { PublicationStageLoader } from "../src/application/services/publication/publicationStageLoader";
import { reviewWorld } from "./execution-review-support";
import { stageFixture } from "./publication-support";
import { insertFlowDevSession } from "./session-interaction-support";
import { closeTaskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

const BLOCKING_STATES = ["implementing", "reviewing", "fixing", "blocked"] as const;
const RELEASING_STATES = ["approved", "accepted"] as const;
const PENDING_REASON = "execution_review_pending";

async function stageOf(world: Awaited<ReturnType<typeof reviewWorld>>, overrides: Parameters<typeof stageFixture>[0] = {}) {
  const deps = stageFixture({ cycleState: null, ...overrides });
  deps.executionReviews = world.dao;
  return new PublicationStageLoader(deps).load({ taskId: world.setup.taskId, projectId: world.setup.project.id });
}

describe("publication stage with an execution review", () => {
  it.each(BLOCKING_STATES)("V-09a blocks publication while the execution review is %s", async (state) => {
    const world = await reviewWorld();
    await world.createReview();
    await world.setState(state, 1);
    expect(await stageOf(world)).toMatchObject({ available: false, blockReason: PENDING_REASON });
  });

  it.each(RELEASING_STATES)("V-09b releases publication when the execution review is %s without any review cycle", async (state) => {
    const world = await reviewWorld();
    await world.createReview();
    await world.setState(state, 1);
    expect(await stageOf(world)).toMatchObject({ available: true, blockReason: null });
  });

  it("V-10b keeps the old rule for a work whose execution session has no record", async () => {
    const world = await reviewWorld();
    expect(await stageOf(world)).toMatchObject({ available: false, blockReason: "review_not_approved" });
    expect(await stageOf(world, { cycleState: "accepted" })).toMatchObject({ available: true, blockReason: null });
  });

  it("V-10b keeps an accepted review cycle publishing on a Tech Spec route work", async () => {
    const world = await reviewWorld({ route: "tech_spec" });
    expect(await stageOf(world, { cycleState: "accepted" })).toMatchObject({ available: true, blockReason: null });
  });

  it("V-10c follows the latest execution session when picking the flow", async () => {
    const world = await reviewWorld();
    await world.createReview();
    await world.setState("approved", 2);
    expect(await stageOf(world)).toMatchObject({ available: true });
    await insertFlowDevSession(world.setup, world.decisionId, { status: "ended", route: "direct_execution", openedAt: new Date("2030-01-01T00:00:00Z") });
    expect(await stageOf(world)).toMatchObject({ available: false, blockReason: "review_not_approved" });
  });
});
