import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskReviewCycles, taskReviewFixLabels } from "../src/infra/database/schema";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { closeTaskFixture } from "./task-api-support";
import { reviewCycleWorld } from "./review-cycle-support";

afterEach(closeTaskFixture);

describe("review fix defaults", () => {
  it("V-04f reads the latest default and only its chosen type labels", async () => {
    const world = await reviewCycleWorld();
    const choice = { agent: "codex" as const, model: "gpt-5", effort: "high" };
    const own = { agent: "claude" as const, model: "sonnet", effort: "low" };
    const cycle = await new DrizzleReviewCycleDao(world.setup.database).create({ taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: "host-test", startedBy: world.setup.ownerId, requestKey: crypto.randomUUID(), reviewer: own, executor: choice, fixes: { default: choice, byType: [{ type: "refactor", choice: own }] }, tasksFolder: "docs/specs/login", partial: false });
    await world.setup.database.update(taskReviewCycles).set({ state: "approved" }).where(eq(taskReviewCycles.id, cycle.id));
    await world.setup.database.insert(taskReviewFixLabels).values({ cycleId: cycle.id, label: "database", agent: "codex", model: "gpt-5", effort: "low", chosen: false });
    const view = await world.service.get({ taskId: world.setup.taskId });
    const expected = { default: choice, byType: [{ type: "refactor", choice: own }] };
    expect(view.defaults.fixes).toEqual(expected);
    expect(view.cycle?.fixes).toEqual(expected);
    expect(view.cycle).not.toHaveProperty("executor");
  });
});
