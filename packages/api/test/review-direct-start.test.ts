import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskReviewCycles } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { reviewCycleRows, reviewInput } from "./review-cycle-support";
import { DIRECT_CRITERIA_PATH, directReviewWorld } from "./review-direct-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("review start on the direct route", () => {
  it("V-09a starts a criteria cycle in the criteria folder without a task set", async () => {
    const world = await directReviewWorld();
    const { criteriaId } = await world.approveCriteria();
    const view = await world.service.start(reviewInput(world));
    expect(view).toMatchObject({ state: "reviewing", basis: "criteria", round: 1 });
    expect(await world.cycleRow(view.id)).toMatchObject({ basis: "criteria", criteriaId, tasksFolder: "docs/specs/login-sem-senha" });
    expect(await world.service.get({ taskId: world.setup.taskId })).toMatchObject({ basis: "criteria", criteria: { path: DIRECT_CRITERIA_PATH, approvedBy: expect.any(String), approvedAt: "2026-11-27T14:10:00.000Z" } });
  });

  it("V-10a refuses to start without approved criteria and creates no cycle", async () => {
    const world = await directReviewWorld();
    await expect(world.service.start(reviewInput(world))).rejects.toMatchObject({ reason: "review_criteria_missing" });
    expect(await reviewCycleRows(world)).toEqual([]);
    expect(await world.service.get({ taskId: world.setup.taskId })).toMatchObject({ basis: null, criteria: null });
  });

  it("V-10b starts an Issue cycle in docs/specs/issue-N when confirmed without criteria", async () => {
    const world = await directReviewWorld();
    const view = await world.service.start(reviewInput(world, { withoutCriteria: true }));
    expect(await world.cycleRow(view.id)).toMatchObject({ basis: "issue", criteriaId: null, tasksFolder: `docs/specs/issue-${world.issueNumber}` });
  });

  it("V-10c keeps an Issue cycle as Issue after criteria are approved and uses criteria in the next cycle", async () => {
    const world = await directReviewWorld();
    const first = await world.service.start(reviewInput(world, { withoutCriteria: true }));
    const { criteriaId } = await world.approveCriteria();
    expect(await world.cycleRow(first.id)).toMatchObject({ basis: "issue", criteriaId: null });
    expect((await world.service.get({ taskId: world.setup.taskId })).basis).toBe("issue");
    await world.setup.database.update(taskReviewCycles).set({ state: "stopped", endedAt: new Date() }).where(eq(taskReviewCycles.id, first.id));
    const second = await world.service.start(reviewInput(world, { requestKey: crypto.randomUUID() }));
    expect(await world.cycleRow(second.id)).toMatchObject({ basis: "criteria", criteriaId });
  });
});
