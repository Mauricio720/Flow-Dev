import { afterEach, describe, expect, it } from "vitest";
import { taskReviewCycles } from "../src/infra/database/schema";
import { applyMigration, testDatabase } from "./database";
import { closeTaskFixture } from "./task-api-support";
import { world } from "./terminal-tracking-support";

afterEach(closeTaskFixture);

describe("0063 review fix batches migration", () => {
  it("V-10b creates and rolls back only the label and batch tables", async () => {
    const { setup } = await world();
    const [cycle] = await setup.database.insert(taskReviewCycles).values({
      taskId: setup.taskId,
      projectId: setup.project.id,
      hostId: "host-test",
      startedBy: setup.ownerId,
      requestKey: crypto.randomUUID(),
      reviewerAgent: "claude",
      reviewerModel: "opus",
      reviewerEffort: "max",
      executorAgent: "claude",
      executorModel: "opus",
      executorEffort: "max",
      tasksFolder: "docs/specs/test",
      partial: false,
    }).returning();
    await applyMigration(setup.client, "0063_review_fix_batches_rollback");
    const [rolledBack] = await setup.client`select to_regclass('task_review_fix_labels') as labels, to_regclass('task_review_fix_batches') as batches, to_regclass('task_review_cycles') as cycles`;
    const existingCycle = await setup.database.select().from(taskReviewCycles);
    expect(rolledBack).toEqual({ labels: null, batches: null, cycles: "task_review_cycles" });
    expect(existingCycle.map((row) => row.id)).toContain(cycle!.id);
    await applyMigration(setup.client, "0063_review_fix_batches");
    const [reapplied] = await setup.client`select to_regclass('task_review_fix_labels') as labels, to_regclass('task_review_fix_batches') as batches`;
    expect(reapplied).toEqual({ labels: "task_review_fix_labels", batches: "task_review_fix_batches" });
  });
});
