import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskReviewCycles } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { qaCycleWorld } from "./qa-cycle-support";
import { seedTaskSet } from "./plan-support";
import { seedCycle } from "./qa-cycle-start-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("QA cycle coordination", () => {
  it("V-04g returns the same cycle for a repeated actor and request key", async () => {
    const world = await qaCycleWorld();
    await seedCycle({ world });
    const input = world.input();
    const first = await world.service.start(input);
    expect(await world.service.start(input)).toEqual(first);
    expect(await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.kind, "qa"))).toHaveLength(1);
  });

  it("V-04h lets only one concurrent QA start create an active cycle", async () => {
    const world = await qaCycleWorld();
    await seedCycle({ world });
    const results = await Promise.allSettled([world.service.start(world.input()), world.service.start(world.input())]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    const rejected = results.find((result) => result.status === "rejected");
    expect(rejected?.status === "rejected" && rejected.reason.reason).toBe("qa_cycle_active");
    expect(await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.kind, "qa"))).toHaveLength(1);
  });

  it("V-04i keeps Review and QA mutually exclusive across starts", async () => {
    const qa = await qaCycleWorld();
    await seedCycle({ world: qa });
    await qa.service.start(qa.input());
    await seedTaskSet(qa, { ids: ["task_01", "task_02", "task_03"], statuses: { task_01: "completed", task_02: "completed", task_03: "completed" } });
    await expect(qa.reviewService.start(qa.reviewInput())).rejects.toMatchObject({ reason: "qa_cycle_active" });
    const review = await qaCycleWorld();
    await seedTaskSet(review, { ids: ["task_01", "task_02", "task_03"], statuses: { task_01: "completed", task_02: "completed", task_03: "completed" } });
    await review.reviewService.start(review.reviewInput());
    await expect(review.service.start(review.input())).rejects.toMatchObject({ reason: "review_cycle_active" });
  });

  it("V-04i resolves concurrent Review and QA starts to a typed active-cycle conflict", async () => {
    const world = await qaCycleWorld();
    await seedCycle({ world });
    await seedTaskSet(world, { ids: ["task_01", "task_02", "task_03"], statuses: { task_01: "completed", task_02: "completed", task_03: "completed" } });
    const results = await Promise.allSettled([world.service.start(world.input()), world.reviewService.start(world.reviewInput())]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    const rejected = results.find((result) => result.status === "rejected");
    expect(rejected?.status === "rejected" && ["qa_cycle_active", "review_cycle_active"].includes(rejected.reason.reason)).toBe(true);
    expect(await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.state, "reviewing"))).toHaveLength(1);
  });
});
