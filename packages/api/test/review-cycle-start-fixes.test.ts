import { afterEach, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { taskReviewCycles, taskReviewFixLabels } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { EXECUTOR, REVIEWER, reviewCycleWorld, reviewInput, seedReviewTasks } from "./review-cycle-support";

afterEach(closeTaskFixture);

describe("review cycle fix choices", () => {
  it("V-04a stores the default on the cycle and selected types atomically", async () => {
    const world = await reviewCycleWorld();
    await seedReviewTasks(world);
    const fixes = { default: REVIEWER, byType: [{ type: "backend" as const, choice: REVIEWER }, { type: "refactor" as const, choice: EXECUTOR }] };
    const view = await world.service.start(reviewInput(world, { fixes }));
    const [cycle] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, view.id));
    const labels = await world.setup.database.select().from(taskReviewFixLabels).where(eq(taskReviewFixLabels.cycleId, view.id)).orderBy(sql`${taskReviewFixLabels.label} collate "C"`);
    expect(cycle).toMatchObject({ executorAgent: "claude", executorModel: "opus", executorEffort: "max" });
    expect(labels.map(({ label, agent, model, effort, chosen }) => ({ label, agent, model, effort, chosen }))).toEqual([{ label: "(padrão)", agent: "claude", model: "opus", effort: "max", chosen: false }, { label: "backend", agent: "claude", model: "opus", effort: "max", chosen: true }, { label: "refactor", agent: "claude", model: "sonnet", effort: "high", chosen: true }]);
  });
});
