import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { reviewInitialPrompt } from "../src/application/services/review/reviewPrompts";
import { taskReviewCycles } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { REVIEW_TASK_IDS, reviewCycleRows, reviewCycleWorld, reviewInput, seedReviewTasks } from "./review-cycle-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("task-set reviews after the direct bases", () => {
  it("V-11a keeps the task-set guards and ignores withoutCriteria on Tech Spec routes", async () => {
    const world = await reviewCycleWorld();
    await expect(world.service.start(reviewInput(world, { withoutCriteria: true }))).rejects.toMatchObject({ reason: "task_set_unavailable" });
    await seedReviewTasks(world, [REVIEW_TASK_IDS[0]!]);
    await expect(world.service.start(reviewInput(world, { withoutCriteria: true }))).rejects.toMatchObject({ reason: "review_tasks_incomplete", fieldErrors: { count: "1", total: "7" } });
    expect(await reviewCycleRows(world)).toEqual([]);
  });

  it("V-11a stores tasks as the basis, reports it in get and keeps the #9 prompt", async () => {
    const world = await reviewCycleWorld();
    await seedReviewTasks(world);
    const view = await world.service.start(reviewInput(world));
    const [row] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, view.id));
    expect(row).toMatchObject({ basis: "tasks", criteriaId: null, tasksFolder: "docs/specs/login" });
    expect(await world.service.get({ taskId: world.setup.taskId })).toMatchObject({ basis: "tasks", criteria: null, tasks: { total: 7, completed: 7 } });
    expect(reviewInitialPrompt({ folder: row!.tasksFolder, partial: false, basis: "tasks" })).toBe(reviewInitialPrompt({ folder: row!.tasksFolder, partial: false }));
    expect(reviewInitialPrompt({ folder: row!.tasksFolder, partial: false })).toContain("registre a linha na \"Revisão final\" do _tasks.md");
  });
});
