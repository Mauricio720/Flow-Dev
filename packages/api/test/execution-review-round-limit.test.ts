import { afterEach, describe, expect, it } from "vitest";
import { closeTaskFixture } from "./task-api-support";
import { seedAutomation } from "./automation-support";
import { fixRequestPrompt } from "../src/application/services/execution-review/executionReviewPrompts";
import { ExecutionReviewReader } from "../src/application/services/execution-review/executionReviewReader";
import { DrizzleAutomationDao } from "../src/infra/database/dao/automation/drizzleAutomationDao";
import { BLOCK, PENDING_REPORT, stepWorld } from "./execution-review-step-support";
import { REPORT_PATH } from "./execution-review-support";

afterEach(closeTaskFixture);

async function answeredPendingWorld() {
  const world = await stepWorld();
  await world.step.run();
  await world.deliver(world.session.id);
  world.files.set(REPORT_PATH, PENDING_REPORT);
  await world.answer(world.session.id, BLOCK);
  return world;
}

describe("execution review round limit", () => {
  it("V-08a preserves the pending verdict and blocks without sending a correction at the limit", async () => {
    const world = await answeredPendingWorld();
    await seedAutomation(world.setup, { stageRules: { roundLimit: 3, acceptCaveats: false } });
    await world.setState("reviewing", 3);
    await world.step.run();
    expect(await world.reviewRow()).toMatchObject({ state: "blocked", round: 3 });
    expect(await world.dao.listRounds(world.review.id)).toMatchObject([{ round: 3, verdict: "pending", pending: 1 }]);
    expect(await world.queuedOf(world.session.id)).toEqual([]);
    expect(world.log.events("info")).toContain("execution_review.blocked");
    expect(world.events).toContainEqual(expect.objectContaining({ code: "EV-24" }));
    const review = await world.dao.findBySession(world.session.id);
    const reader = new ExecutionReviewReader({ reviews: world.dao, sessions: { findById: async () => ({ projectId: world.setup.project.id }) as never }, control: { requireOwn: async () => undefined }, roundLimit: new DrizzleAutomationDao(world.setup.database) });
    expect(await reader.view(review!, { projectId: world.setup.project.id, taskId: world.setup.taskId, actorId: world.setup.ownerId })).toMatchObject({ roundLimit: 3, actions: ["accept", "guide"] });
  });

  it("V-08c keeps correcting at round seven when no automation is active", async () => {
    const world = await answeredPendingWorld();
    await world.setState("reviewing", 7);
    await world.step.run();
    expect(await world.reviewRow()).toMatchObject({ state: "fixing", round: 7 });
    expect((await world.queuedOf(world.session.id)).map(({ content }) => content)).toEqual([fixRequestPrompt({ round: 7, reportPath: REPORT_PATH })]);
  });
});
