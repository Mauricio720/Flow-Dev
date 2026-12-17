import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { taskReviewCycles } from "../src/infra/database/schema";
import { FLOW_CRITERIA_FOLDER, seedExecutionReview, setReviewState } from "./execution-review-flow-support";
import { qaCycleWorld } from "./qa-cycle-support";
import { seedCycle } from "./qa-cycle-start-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const FINISHED_STATES = ["approved", "accepted"] as const;
const UNFINISHED_STATES = ["implementing", "reviewing", "fixing", "blocked"] as const;

describe("QA start after an execution review", () => {
  it.each(UNFINISHED_STATES)("V-09d refuses to start QA and keeps the gate closed while the execution review is %s", async (state) => {
    const world = await qaCycleWorld();
    await seedExecutionReview({ setup: world.setup, state });
    await expect(world.service.start(world.input())).rejects.toMatchObject({ reason: "qa_gate_closed" });
    const scope = { projectId: world.setup.project.id, taskId: world.setup.taskId };
    expect(await world.callerFor(world.setup.ownerId).qa.get(scope)).toMatchObject({ gate: { open: false, reason: "review_not_approved" } });
  });

  it.each(FINISHED_STATES)("V-09d starts QA on the approved criteria when the execution review is %s", async (state) => {
    const world = await qaCycleWorld();
    const { criteria } = await seedExecutionReview({ setup: world.setup, state });
    const scope = { projectId: world.setup.project.id, taskId: world.setup.taskId };
    expect(await world.callerFor(world.setup.ownerId).qa.get(scope)).toMatchObject({ gate: { open: true, reason: null } });
    const started = await world.service.start(world.input());
    const [qa] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, started.cycleId));
    expect(qa).toMatchObject({ kind: "qa", state: "reviewing", stepRole: "qa_plan", basis: "criteria", criteriaId: criteria.id, tasksFolder: FLOW_CRITERIA_FOLDER });
  });

  it("V-09d reopens the gate when the blocked review is later accepted", async () => {
    const world = await qaCycleWorld();
    const { review } = await seedExecutionReview({ setup: world.setup, state: "blocked" });
    await expect(world.service.start(world.input())).rejects.toMatchObject({ reason: "qa_gate_closed" });
    await setReviewState(world.setup, review.id, "accepted");
    expect(await world.service.start(world.input())).toMatchObject({ cycleId: expect.any(String) });
  });

  it("V-10d keeps the old gate for a work without an execution review", async () => {
    const world = await qaCycleWorld();
    await expect(world.service.start(world.input())).rejects.toMatchObject({ reason: "qa_gate_closed" });
    const review = await seedCycle({ world });
    const started = await world.service.start(world.input());
    const [qa] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, started.cycleId));
    expect(qa).toMatchObject({ kind: "qa", basis: "tasks", criteriaId: null, tasksFolder: review.tasksFolder });
  });
});
