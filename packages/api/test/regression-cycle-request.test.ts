import { afterEach, describe, expect, it } from "vitest";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { taskPlanningDecisions, taskReviewCycles, taskTerminalSessions } from "../src/infra/database/schema";
import type { ReviewAction } from "../src/application/services/review/reviewCycleTypes";
import type { RegressionRequestInput } from "../src/application/services/review/regressionCycleService";
import { FIXER, RUNNER, regressionApiWorld, type RegressionApiWorld } from "./regression-api-support";
import { seedCycle } from "./qa-cycle-start-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { setChoice } from "./worktree-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const AT = new Date("2026-12-02T10:00:00Z");
const OTHER = { agent: "claude" as const, model: "opus", effort: "high" };

async function cycleRow(world: RegressionApiWorld, id: string) {
  return (await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, id)))[0]!;
}

async function session(world: RegressionApiWorld) {
  const [decision] = await world.setup.database.select().from(taskPlanningDecisions).where(eq(taskPlanningDecisions.taskId, world.setup.taskId));
  const [row] = await world.setup.database.insert(taskTerminalSessions).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, userId: world.setup.ownerId, planningDecisionId: decision!.id, route: "tech_spec", requestKey: crypto.randomUUID(), checkoutPath: world.clone, dirty: false, status: "ended", endedAt: AT }).returning();
  return row!.id;
}

async function seedRegression(world: RegressionApiWorld, state: string, patch: Partial<typeof taskReviewCycles.$inferInsert> = {}) {
  const cycle = await seedCycle({ world, kind: "regression", state, reviewer: RUNNER, executor: FIXER });
  if (Object.keys(patch).length) await world.setup.database.update(taskReviewCycles).set(patch).where(eq(taskReviewCycles.id, cycle.id));
  return cycleRow(world, cycle.id);
}

function requestOf(world: RegressionApiWorld, row: { id: string; revision: number }, action: ReviewAction, patch: Partial<RegressionRequestInput> = {}) {
  return world.regression.request({ taskId: world.setup.taskId, cycleId: row.id, revision: row.revision, action, by: world.setup.ownerId, at: AT, ...patch });
}

describe("regression cycle requests", () => {
  it("V-05g records an allowed action with its author", async () => {
    const world = await regressionApiWorld();
    const row = await seedRegression(world, "caveats");
    expect(await requestOf(world, row, "fix")).toEqual({ ok: true });
    expect(await cycleRow(world, row.id)).toMatchObject({ pendingAction: "fix", pendingBy: world.setup.ownerId, revision: row.revision + 1, state: "caveats" });
  });

  it("V-05g refuses a stale revision or another cycle and changes nothing", async () => {
    const world = await regressionApiWorld();
    const row = await seedRegression(world, "caveats");
    await expect(requestOf(world, { ...row, revision: row.revision + 1 }, "fix")).rejects.toMatchObject({ reason: "regression_cycle_changed" });
    await expect(requestOf(world, { ...row, id: crypto.randomUUID() }, "fix")).rejects.toMatchObject({ reason: "regression_cycle_changed" });
    expect(await cycleRow(world, row.id)).toEqual(row);
  });

  it.each([["reviewing", "fix"], ["caveats", "stop"], ["failed", "fix"], ["stopped", "retry"], ["approved", "retry"], ["accepted", "stop"]] as const)("V-05g refuses %s -> %s and changes nothing", async (state, action) => {
    const world = await regressionApiWorld();
    const row = await seedRegression(world, state);
    await expect(requestOf(world, row, action)).rejects.toMatchObject({ reason: "review_action_invalid" });
    expect(await cycleRow(world, row.id)).toEqual(row);
  });

  it.each(["approved", "accepted"])("V-05g accepts changes on a %s cycle only after the code changed", async (state) => {
    const world = await regressionApiWorld();
    await setChoice(world.setup, "checkout");
    const codeTree = await world.regressionDeps.code.current({ taskId: world.setup.taskId, projectId: world.setup.project.id });
    const row = await seedRegression(world, state, { codeTree });
    await expect(requestOf(world, row, "accept")).rejects.toMatchObject({ reason: "review_action_invalid" });
    await mkdir(join(world.clone, "src"), { recursive: true });
    await writeFile(join(world.clone, "src/changed.ts"), "export const changed = true;\n");
    expect(await requestOf(world, row, "accept")).toEqual({ ok: true });
    expect(await cycleRow(world, row.id)).toMatchObject({ pendingAction: "accept" });
  });

  it.each([["runner", { runner: OTHER }, { reviewerEffort: "high", reviewSessionId: null }, "executeSessionId"], ["executor", { executor: OTHER }, { executorModel: "opus", executeSessionId: null }, "reviewSessionId"]] as const)("V-05h retries with a new %s and releases only that session", async (_label, patch, expected, kept) => {
    const world = await regressionApiWorld();
    const ids = { reviewSessionId: await session(world), executeSessionId: await session(world) };
    const row = await seedRegression(world, "failed", { ...ids, stepRole: "regression" });
    await requestOf(world, row, "retry", patch);
    expect(await cycleRow(world, row.id)).toMatchObject({ pendingAction: "retry", ...expected, [kept]: ids[kept] });
  });

  it("V-05h keeps both sessions when the retry repeats the same agents", async () => {
    const world = await regressionApiWorld();
    const ids = { reviewSessionId: await session(world), executeSessionId: await session(world) };
    const row = await seedRegression(world, "failed", { ...ids, stepRole: "regression" });
    await requestOf(world, row, "retry", { runner: RUNNER, executor: FIXER });
    expect(await cycleRow(world, row.id)).toMatchObject({ pendingAction: "retry", ...ids });
  });
});
