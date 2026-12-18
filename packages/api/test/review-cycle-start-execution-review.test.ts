import { afterEach, describe, expect, it } from "vitest";
import { taskErrorMessage } from "../src/application/services/tasks/taskErrorMessage";
import { PublicationStageLoader } from "../src/application/services/publication/publicationStageLoader";
import { DrizzleExecutionReviewDao } from "../src/infra/database/dao/execution-review/drizzleExecutionReviewDao";
import { seedExecutionReview } from "./execution-review-flow-support";
import { stageFixture } from "./publication-support";
import { insertFlowDevSession } from "./session-interaction-support";
import { reviewCycleRows, reviewCycleWorld, reviewInput, seedReviewTasks } from "./review-cycle-support";
import { closeTaskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

const DIRECT_REVIEWS_IN_EXECUTION = "A rota direta revisa na própria execução.";
const NEW_SESSION_OPENED_AT = new Date("2030-01-01T00:00:00Z");
const OLD_SESSION_OPENED_AT = new Date("2020-01-01T00:00:00Z");

describe("review cycle start with an execution review", () => {
  it("V-09c refuses to start a review cycle and creates none", async () => {
    const world = await reviewCycleWorld();
    await seedReviewTasks(world);
    await seedExecutionReview({ setup: world.setup, decisionId: world.decisionId, state: "fixing" });
    await expect(world.service.start(reviewInput(world))).rejects.toMatchObject({ reason: "review_direct_in_execution" });
    expect(taskErrorMessage("review_direct_in_execution")).toBe(DIRECT_REVIEWS_IN_EXECUTION);
    expect(await reviewCycleRows(world)).toHaveLength(0);
  });

  it("V-10c allows a review cycle for a work whose only execution session has no record", async () => {
    const world = await reviewCycleWorld();
    await seedReviewTasks(world);
    await insertFlowDevSession(world.setup, world.decisionId, { route: "direct_execution", status: "ended", openedAt: OLD_SESSION_OPENED_AT });
    expect(await world.service.start(reviewInput(world))).toMatchObject({ state: "reviewing" });
    expect(await reviewCycleRows(world)).toHaveLength(1);
  });

  it("V-10c lets a newer session without a record take the work back to the old flow", async () => {
    const world = await reviewCycleWorld();
    await seedReviewTasks(world);
    await seedExecutionReview({ setup: world.setup, decisionId: world.decisionId, state: "approved", openedAt: OLD_SESSION_OPENED_AT });
    await insertFlowDevSession(world.setup, world.decisionId, { route: "direct_execution", status: "ended", openedAt: NEW_SESSION_OPENED_AT });
    expect(await world.service.start(reviewInput(world))).toMatchObject({ state: "reviewing" });
    expect(await reviewCycleRows(world)).toHaveLength(1);
  });

  it("V-10c keeps the publication following the new execution session over an older accepted cycle", async () => {
    const world = await reviewCycleWorld();
    await seedExecutionReview({ setup: world.setup, decisionId: world.decisionId, state: "fixing", openedAt: NEW_SESSION_OPENED_AT });
    const deps = stageFixture({ cycleState: "accepted" });
    deps.executionReviews = new DrizzleExecutionReviewDao(world.setup.database);
    const stage = await new PublicationStageLoader(deps).load({ taskId: world.setup.taskId, projectId: world.setup.project.id });
    expect(stage).toMatchObject({ available: false, blockReason: "execution_review_pending" });
  });
});
