import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskPlanningDecisions, taskReviewCycles, taskTerminalSessions } from "../src/infra/database/schema";
import { seedTaskSet } from "./plan-support";
import { FLOW_CRITERIA_FOLDER, seedExecutionReview } from "./execution-review-flow-support";
import { FIXER, RUNNER, regressionApiWorld } from "./regression-api-support";
import { seedCycle } from "./qa-cycle-start-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const TASKS = { ids: ["task_01", "task_02", "task_03"], statuses: { task_01: "completed", task_02: "completed", task_03: "completed" } } as const;
const CHOSEN = { reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "max", executorAgent: "claude", executorModel: "sonnet", executorEffort: "high" };

describe("regression cycle start", () => {
  it.each(["approved", "accepted"])("V-05a starts in the tasks folder after a %s review with the chosen agents", async (state) => {
    const world = await regressionApiWorld();
    const review = await seedCycle({ world, state });
    const started = await world.regression.start(world.regressionInput({ runner: RUNNER, executor: FIXER }));
    const [cycle] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, started.cycleId));
    expect(cycle).toMatchObject({ kind: "regression", state: "reviewing", stepRole: "regression", round: 1, tasksFolder: review.tasksFolder, codeTree: null, ...CHOSEN });
  });

  it("V-05a starts on the criteria folder after an approved execution review in the direct route", async () => {
    const world = await regressionApiWorld();
    const { criteria } = await seedExecutionReview({ setup: world.setup, state: "approved" });
    const started = await world.regression.start(world.regressionInput());
    const [cycle] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, started.cycleId));
    expect(cycle).toMatchObject({ kind: "regression", basis: "criteria", criteriaId: criteria.id, tasksFolder: FLOW_CRITERIA_FOLDER, ...CHOSEN });
  });

  it.each([["no review", null], ["a stopped review", "stopped"]] as const)("V-05b refuses with %s and creates nothing", async (_label, state) => {
    const world = await regressionApiWorld();
    if (state) await seedCycle({ world, state });
    await expect(world.regression.start(world.regressionInput())).rejects.toMatchObject({ reason: "regression_gate_closed" });
    expect(await world.cyclesOfKind("regression")).toHaveLength(0);
  });

  it("V-05b refuses while the execution review is blocked", async () => {
    const world = await regressionApiWorld();
    await seedExecutionReview({ setup: world.setup, state: "blocked" });
    await expect(world.regression.start(world.regressionInput())).rejects.toMatchObject({ reason: "regression_gate_closed" });
    expect(await world.cyclesOfKind("regression")).toHaveLength(0);
  });

  it.each([["review", "review_cycle_active"], ["qa", "qa_cycle_active"]] as const)("V-05c refuses while a %s cycle is open", async (kind, reason) => {
    const world = await regressionApiWorld();
    await seedCycle({ world });
    await seedCycle({ world, kind, state: "caveats" });
    await expect(world.regression.start(world.regressionInput())).rejects.toMatchObject({ reason });
    expect(await world.cyclesOfKind("regression")).toHaveLength(0);
  });

  it("V-05c blocks Review, QA and another Regression while a Regression is open", async () => {
    const world = await regressionApiWorld();
    await seedCycle({ world });
    await seedTaskSet(world, { ids: [...TASKS.ids], statuses: { ...TASKS.statuses } });
    await world.regression.start(world.regressionInput());
    await expect(world.reviewService.start(world.reviewInput())).rejects.toMatchObject({ reason: "regression_cycle_active" });
    await expect(world.service.start(world.input())).rejects.toMatchObject({ reason: "regression_cycle_active" });
    await expect(world.regression.start(world.regressionInput())).rejects.toMatchObject({ reason: "regression_cycle_active" });
    expect(await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.state, "reviewing"))).toHaveLength(1);
  });

  it("V-05d creates a single cycle for concurrent starts", async () => {
    const world = await regressionApiWorld();
    await seedCycle({ world });
    const results = await Promise.allSettled([world.regression.start(world.regressionInput()), world.regression.start(world.regressionInput())]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    const rejected = results.find((result) => result.status === "rejected");
    expect(rejected?.status === "rejected" && rejected.reason.reason).toBe("regression_cycle_active");
    expect(await world.cyclesOfKind("regression")).toHaveLength(1);
  });

  it("V-05d returns the same cycle for a repeated request key", async () => {
    const world = await regressionApiWorld();
    await seedCycle({ world });
    const input = world.regressionInput();
    const first = await world.regression.start(input);
    expect(await world.regression.start(input)).toEqual(first);
    expect(await world.cyclesOfKind("regression")).toHaveLength(1);
  });

  it("V-05e refuses with the open-session count and starts after confirmation", async () => {
    const world = await regressionApiWorld();
    await seedCycle({ world });
    const [decision] = await world.setup.database.select().from(taskPlanningDecisions).where(eq(taskPlanningDecisions.taskId, world.setup.taskId));
    await world.setup.database.insert(taskTerminalSessions).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, userId: world.setup.ownerId, planningDecisionId: decision!.id, route: "tech_spec", requestKey: crypto.randomUUID(), checkoutPath: world.clone, dirty: false, status: "running" });
    await expect(world.regression.start(world.regressionInput())).rejects.toMatchObject({ reason: "qa_sessions_open", fieldErrors: { count: "1" } });
    const started = await world.regression.start(world.regressionInput({ confirmOpenSessions: true }));
    expect((await world.cyclesOfKind("regression")).map((cycle) => cycle.id)).toEqual([started.cycleId]);
  });
});
